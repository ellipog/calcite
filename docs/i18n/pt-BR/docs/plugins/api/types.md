---
title: Tipos
description: Os enums de calcite_v1 e os layouts de seus registros em lote.
---

# Tipos

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

## Enums {#enums}

Enums passam pela ABI como `u32`. Um enum de sinalizadores é um conjunto de bits de seus valores.

### LogLevel

A gravidade de uma linha do log.

| Valor | Número | Significado |
| --- | --- | --- |
| `trace` | 0 | Detalhes para rastrear um problema. |
| `debug` | 1 | Detalhes de depuração. |
| `info` | 2 | Operação normal. |
| `warn` | 3 | Algo que o operador deve verificar. |
| `error` | 4 | Algo falhou. |

### GameMode

O modo de jogo de um jogador.

| Valor | Número | Significado |
| --- | --- | --- |
| `survival` | 0 | Modo sobrevivência. |
| `creative` | 1 | Modo criativo. |
| `adventure` | 2 | Modo aventura. |
| `spectator` | 3 | Modo espectador. |

### Registry

Os registros em que um ID com namespace é resolvido ou registrado.

| Valor | Número | Significado |
| --- | --- | --- |
| `block` | 0 | Blocos. |
| `item` | 1 | Itens. |
| `entity_type` | 2 | Tipos de entidades. |
| `block_entity_type` | 3 | Tipos de entidades de bloco. |
| `fluid` | 4 | Fluidos. |
| `biome` | 5 | Biomas. |
| `dimension_type` | 6 | Tipos de dimensões. |
| `sound_event` | 7 | Eventos sonoros. |
| `particle_type` | 8 | Tipos de partículas. |
| `mob_effect` | 9 | Efeitos de criaturas. |
| `enchantment` | 10 | Encantamentos. |
| `data_component_type` | 11 | Tipos de componentes de dados, com seus codecs de rede e NBT. |
| `menu` | 12 | Tipos de menus (telas). |
| `recipe_type` | 13 | Tipos de receitas. |
| `recipe_serializer` | 14 | Serializadores de receitas. |
| `command_argument_type` | 15 | Tipos de argumentos de comandos. |
| `damage_type` | 16 | Tipos de dano. |
| `potion` | 17 | Poções. |
| `attribute` | 18 | Atributos de entidades. |
| `game_event` | 19 | Eventos do jogo, como vibrações de sculk. |
| `density_function` | 20 | Funções de densidade da geração do mundo. |
| `structure` | 21 | Estruturas da geração do mundo. |
| `loot_table` | 22 | Tabelas de saque. |
| `dimension` | 23 | Dimensões (level stems). |
| `villager_profession` | 24 | Profissões de aldeões. |

### Heightmap

Os tipos de mapas de altura do vanilla.

| Valor | Número | Significado |
| --- | --- | --- |
| `world_surface_wg` | 0 | O bloco que não é ar mais alto durante a geração. |
| `world_surface` | 1 | O bloco mais alto que não é ar. |
| `ocean_floor_wg` | 2 | O bloco mais alto que impede o movimento durante a geração. |
| `ocean_floor` | 3 | O bloco mais alto que impede o movimento. |
| `motion_blocking` | 4 | O bloco mais alto que impede o movimento ou contém um fluido. |
| `motion_blocking_no_leaves` | 5 | Como `motion_blocking`, sem contar as folhas. |

### BlockUpdate

Como aplicar uma alteração de bloco, segundo os sinalizadores de `setBlock` do vanilla. O comum é combinar `neighbors` e `clients`. Um conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `neighbors` | 1 | Atualiza os blocos vizinhos. |
| `clients` | 2 | Envia a alteração aos clientes. |
| `invisible` | 4 | Não renderiza novamente nos clientes. |
| `immediate` | 8 | Renderiza novamente nos clientes de imediato. |
| `known_shape` | 16 | Ignora as atualizações de forma dos blocos vizinhos. |
| `suppress_drops` | 32 | O bloco substituído não derruba nada. |
| `move_by_piston` | 64 | Um pistão está movendo o bloco. |
| `skip_shape_update_on_wire` | 128 | Ignora as atualizações de forma do fio de redstone ao redor do bloco. |
| `skip_block_entity_sideeffects` | 256 | A entidade de bloco removida não executa sua lógica de remoção: um contêiner não derruba o que contém. |
| `skip_on_place` | 512 | Não executa `onPlace` do bloco novo. |

### Priority

Quando um manipulador roda em relação aos outros do mesmo evento ou pacote. Em uma mesma prioridade, executam primeiro as dependências e depois os plugins em ordem de ID.

| Valor | Número | Significado |
| --- | --- | --- |
| `early` | 0 | Executa primeiro. Pode alterar e cancelar o resultado. |
| `normal` | 1 | A prioridade padrão. Pode alterar e cancelar o resultado. |
| `late` | 2 | Depois de `normal`. Pode alterar e cancelar o resultado. |
| `observe` | 3 | Executa por último e vê o resultado final. Não pode alterá-lo. |

### PermissionDefault

Quem tem um nó de permissão quando nenhum provedor de permissões determina o contrário.

| Valor | Número | Significado |
| --- | --- | --- |
| `everyone` | 0 | Todos os jogadores. |
| `op_level_1` | 1 | Operadores de nível 1 ou superior. |
| `op_level_2` | 2 | Operadores de nível 2 ou superior. |
| `op_level_3` | 3 | Operadores de nível 3 ou superior. |
| `op_level_4` | 4 | Operadores de nível 4. |
| `nobody` | 5 | Ninguém até que a permissão seja concedida. |

### DataOwner

A que um registro armazenado pertence e o que ele acompanha (D36).

| Valor | Número | Significado |
| --- | --- | --- |
| `global` | 0 | A instância global do plugin. A chave é 0. |
| `player` | 1 | Um jogador, identificado pelo handle e armazenado pelo UUID. |
| `entity` | 2 | Uma entidade, identificada pelo handle e armazenada pelo UUID. |
| `chunk` | 3 | Um chunk identificado pelo seu handle, que se move com as divisões e fusões de regiões. |
| `world` | 4 | Um mundo, identificado pelo seu handle. |

### Lifetime

Quanto tempo dura um registro armazenado.

| Valor | Número | Significado |
| --- | --- | --- |
| `saved` | 0 | É salvo junto ao mundo nos salvamentos automáticos e no desligamento, e também no diário de resgate. |
| `session` | 1 | Fica na memória até seu dono sair ou o servidor parar, e é preservado nas reinicializações a quente. |

### TaskOwner

O que uma tarefa agendada acompanha. Quando dispara, executa na região em que seu dono estiver.

| Valor | Número | Significado |
| --- | --- | --- |
| `global` | 0 | A instância global. A chave é 0. |
| `player` | 1 | Um jogador, descartado ao sair do servidor. |
| `entity` | 2 | Uma entidade, descartada quando é removida. |
| `chunk` | 3 | Um chunk, descartado quando é descarregado. |

### MessageTarget

O destino de uma mensagem. As mensagens são entregues na barreira, em ordem crescente de ID do remetente e depois por ordem de envio (D50).

| Valor | Número | Significado |
| --- | --- | --- |
| `global` | 0 | A instância global do plugin. A chave é 0. |
| `player` | 1 | A região onde está um jogador. |
| `entity` | 2 | A região onde está uma entidade. |
| `chunk` | 3 | A região que contém um chunk. |

### ProviderMode

Como um provedor assume um sistema do jogo.

| Valor | Número | Significado |
| --- | --- | --- |
| `wrap` | 0 | Envolve o próximo provedor, que pode ser chamado com `provider_call_next`. As camadas são combinadas por ordem de prioridade. |
| `replace` | 1 | Substitui completamente o sistema para seu alvo. Só um plugin vence por alvo. Conflitos são registrados no log e informados aos operadores pelo chat. |

### VirtualKind

Os tipos de objetos que só existem em pacotes.

| Valor | Número | Significado |
| --- | --- | --- |
| `fake_block` | 0 | Blocos exibidos no lugar dos reais. |
| `fake_entity` | 1 | Uma entidade que só existe em pacotes, incluindo entidades de exibição. |
| `hologram` | 2 | Linhas de texto que flutuam em uma posição. |
| `boss_bar` | 3 | Uma barra de chefe. |
| `scoreboard` | 4 | Um objetivo da barra lateral ou uma equipe, exibido sem alterar o placar do mundo. |
| `tab_list` | 5 | Uma entrada sintética na lista exibida pela tecla Tab do jogador. |
| `dialog` | 6 | Uma tela de diálogo. |
| `camera` | 7 | Uma posição de câmera da qual o jogador vê a cena. |
| `world_border` | 8 | Uma borda do mundo exibida apenas para esse jogador. |

### FileOp

O que uma operação assíncrona de arquivo faz dentro da pasta do próprio plugin.

| Valor | Número | Significado |
| --- | --- | --- |
| `read` | 0 | Lê o arquivo inteiro. |
| `write` | 1 | Substitui o arquivo de forma atômica. |
| `append` | 2 | Acrescenta dados ao fim do arquivo. |
| `delete` | 3 | Remove o arquivo. |
| `list` | 4 | Lista os nomes em uma pasta, um por linha. |

### SocketKind

Os tipos de sockets assíncronos.

| Valor | Número | Significado |
| --- | --- | --- |
| `tcp` | 0 | Uma conexão TCP. |
| `udp` | 1 | Um socket UDP. |
| `websocket` | 2 | Uma conexão WebSocket. |

### ProtocolState

Os estados de conexão do protocolo.

| Valor | Número | Significado |
| --- | --- | --- |
| `handshake` | 0 | O handshake. |
| `status` | 1 | Consultas de status. |
| `login` | 2 | Login. |
| `configuration` | 3 | Configuração. |
| `play` | 4 | Jogo. |

### Direction

Em que direção um pacote é enviado.

| Valor | Número | Significado |
| --- | --- | --- |
| `serverbound` | 0 | Do cliente para o servidor. |
| `clientbound` | 1 | Do servidor para o cliente. |

### CallKind

Por que o host chama `calcite_v1_on_call` de um plugin. Se houver entrada, ela é lida com `invocation_input`.

| Valor | Número | Significado |
| --- | --- | --- |
| `event` | 0 | Um evento. O alvo é o ID do evento. Somente quando o plugin assina o mesmo evento em várias prioridades, os 32 bits altos guardam a prioridade mais um. A entrada é um composto NBT com os campos do evento. |
| `command` | 1 | Um comando. O alvo é o handle do comando e a entrada são seus argumentos em um composto NBT. |
| `task` | 2 | Uma tarefa foi disparada. O alvo é o número de callback passado a `task_schedule` e a entrada são os dados capturados. |
| `message` | 3 | Uma mensagem chegou. O alvo é o canal e a entrada é a carga útil. |
| `provider` | 4 | Uma operação de provedor. O alvo é o handle do provedor ou, na operação `goal` de `mob_ai`, o handle retornado por `goal_add`. A operação e a entrada seguem a definição da operação do provedor. |
| `service` | 5 | Outro plugin chamou um serviço exportado. O alvo é o handle do serviço. A entrada contém o índice da função como u32 little-endian, um byte com o comprimento do ID do plugin chamador, os bytes desse ID e a entrada do chamador. O serviço confere o ID do chamador antes de agir em seu nome. |
| `async` | 6 | Uma operação assíncrona terminou. O alvo é o número de callback. Leia o resultado com `async_result`. |
| `packet` | 7 | Um pacote interceptado. O alvo é o handle da assinatura. Leia o pacote com `packet_read`. |
| `config_task` | 8 | Uma etapa de uma tarefa de configuração. O alvo é o handle da tarefa. No início, a entrada é a lista de canais do cliente, separada por NUL e possivelmente vazia. Na resposta, é o canal como string do protocolo, seguido da carga útil. |
| `reload` | 9 | O plugin foi recarregado a quente depois que `calcite_v1_on_load` da nova versão concluiu com sucesso e ela assumiu a operação. O alvo é 0 e a entrada é a versão substituída, em UTF-8. |
| `rpc` | 10 | Um cliente do servidor de administração chamou um método registrado com `rpc_register`. O alvo é o handle do método e a entrada é o texto JSON de `params` da solicitação, vazio se não houver parâmetros. O resultado é definido com `invocation_output` como texto JSON. Se não for definido, a resposta é `null`. Um status negativo retorna o erro -32603 com até 1 KiB do texto de saída em `data`. Assim como uma falha de serviço, isso não é uma falha do plugin. Um pânico ou interrupção por esgotar o orçamento retorna o mesmo erro sem `data`. |
| `callback` | 11 | Um callback de um bloco personalizado ou tipo de entidade personalizado, indicado em `callbacks`. É chamado no plugin que registrou o tipo. O alvo é o handle da entrada do tipo no registro. A entrada é o bit de `BlockCallback` ou `EntityCallback` em um u32 little-endian, seguido do layout indicado pelo callback. Executa na thread do tick, na região do bloco ou da entidade e dentro do orçamento do tick. `use`, `break` e `interact` executam quando o jogador age, o `tick` da entidade no fim do seu turno e `neighbor`, `place`, `tick` e `random_tick` do bloco no fim da etapa que os provocou, na ordem em que ocorreram. Pode ler os blocos da região com `block_get`, `blocks_read` e `world_top_y`. A resposta pode ser vazia. Para `use` e `interact`, pode retornar um byte: 1 indica que o plugin tratou a ação, então o código do modelo não roda. Para `neighbor`, `tick`, `random_tick` e `place`, pode retornar um u32 little-endian com um atraso de 1 a 72000 ticks para agendar um tick naquela posição, se o bloco continuar no mesmo estado. Qualquer outra resposta é uma falha. Uma chamada que falha não faz mais nada. |

### BlockCallback

Os callbacks de um bloco personalizado, um bit por callback, conforme os nomes em `callbacks` na definição. Indicam quais métodos do bloco vanilla o plugin implementa.

| Valor | Número | Significado |
| --- | --- | --- |
| `neighbor` | 1 | `neighborChanged`: um bloco vizinho mudou. Executa depois da lógica do modelo, se o bloco continuar no mesmo estado. A entrada é `BlockNeighborCall`. |
| `tick` | 2 | `tick`: um tick agendado nessa posição foi executado. Executa depois da lógica do modelo. A entrada é `BlockTickCall`. |
| `random_tick` | 4 | `randomTick`: o bloco recebeu um tick aleatório. Seus estados recebem ticks aleatórios. Executa depois da lógica do modelo. A entrada é `BlockTickCall`. |
| `use` | 8 | `useWithoutItem` e `useItemOn`: um jogador usou o bloco. Executa antes da lógica do modelo. A entrada é `BlockUseCall`. |
| `break` | 16 | `playerDestroy`: um jogador quebrou o bloco. Executa depois da lógica do modelo. A entrada é `BlockBreakCall`. |
| `place` | 32 | `onPlace`: o bloco foi colocado. Executa depois da lógica do modelo. A entrada é `BlockPlaceCall`. |

### EntityCallback

Os callbacks de um tipo de entidade personalizado, um bit por callback, conforme os nomes em `callbacks` na definição.

| Valor | Número | Significado |
| --- | --- | --- |
| `tick` | 1 | Seu tick, depois do tick do modelo. A entrada é `EntityTickCall`. |
| `physics` | 2 | Seu movimento e sua física. A entrada é `EntityPhysicsCall`. Ainda não é chamado. |
| `collide` | 4 | A colisão com outras entidades. A entrada é `EntityCollideCall`. Ainda não é chamado. |
| `interact` | 8 | A interação de um jogador com a entidade, antes da lógica do modelo. A entrada é `EntityInteractCall`. |
| `hurt` | 16 | O dano que recebe. A entrada é `EntityHurtCall`. Ainda não é chamado. |

### GoalSelector

A qual seletor de objetivos de uma criatura se aplica uma edição de objetivo.

| Valor | Número | Significado |
| --- | --- | --- |
| `goals` | 0 | Seus objetivos de comportamento, `goalSelector`. |
| `targets` | 1 | Seus objetivos de seleção de alvos, `targetSelector`. |

### GoalPhase

O que o seletor de objetivos de uma criatura pede a um objetivo do plugin na operação `goal` de `mob_ai`.

| Valor | Número | Significado |
| --- | --- | --- |
| `can_use` | 0 | Se pode começar, `canUse`. |
| `can_continue` | 1 | Se pode continuar executando, `canContinueToUse`. |
| `start` | 2 | Começa, `start`. |
| `stop` | 3 | Para, `stop`. |
| `tick` | 4 | Executa neste tick, `tick`. |

### MoveCause

Por que um jogador se moveu.

| Valor | Número | Significado |
| --- | --- | --- |
| `walk` | 0 | O movimento do próprio jogador. |
| `teleport` | 1 | Um teletransporte. |
| `vehicle` | 2 | Um veículo em que o jogador está montado. |
| `pushed` | 3 | Empurrado por uma entidade, um pistão ou pela água. |

### Adoption

Como o jogador foi transferido durante uma reinicialização a quente.

| Valor | Número | Significado |
| --- | --- | --- |
| `kept` | 0 | Continua em jogo na mesma conexão. |
| `reconfigured` | 1 | Mantém a conexão e passa pela configuração novamente. |
| `transferred` | 2 | É enviado por uma transferência e volta em uma nova conexão. |

### Hand

Qual mão é usada em uma interação.

| Valor | Número | Significado |
| --- | --- | --- |
| `main` | 0 | A mão principal. |
| `off` | 1 | A mão secundária. |

### Face

Uma face de um bloco.

| Valor | Número | Significado |
| --- | --- | --- |
| `down` | 0 | -Y. |
| `up` | 1 | +Y. |
| `north` | 2 | -Z. |
| `south` | 3 | +Z. |
| `west` | 4 | -X. |
| `east` | 5 | +X. |

### ClickAction

O que um clique no inventário faz, conforme os tipos de clique do vanilla.

| Valor | Número | Significado |
| --- | --- | --- |
| `pickup` | 0 | Pegar ou colocar. |
| `quick_move` | 1 | Clique com Shift. |
| `swap` | 2 | Trocar com um espaço da barra rápida ou com a mão secundária. |
| `clone` | 3 | Clonar com o botão do meio no modo criativo. |
| `throw` | 4 | Soltar. |
| `quick_craft` | 5 | Arrastar por vários espaços. |
| `pickup_all` | 6 | Clique duplo para coletar. |

### SpawnReason

Por que uma entidade foi gerada.

| Valor | Número | Significado |
| --- | --- | --- |
| `natural` | 0 | Geração natural. |
| `spawner` | 1 | Um gerador ou gerador de desafio. |
| `spawn_egg` | 2 | Um ovo gerador. |
| `breeding` | 3 | Reprodução. |
| `command` | 4 | Um comando. |
| `plugin` | 5 | Um plugin. |
| `chunk_generation` | 6 | Geração de chunks. |
| `structure` | 7 | Uma estrutura. |
| `conversion` | 8 | A conversão de outra entidade, como ao curar um aldeão zumbi. |
| `other` | 9 | Qualquer outro caso. |

### WorldgenStage

As etapas da geração de chunks que um provedor de geração do mundo pode substituir ou envolver.

| Valor | Número | Significado |
| --- | --- | --- |
| `structure_starts` | 0 | Posiciona pontos de início de estruturas. |
| `biomes` | 1 | Preenche os buffers de biomas. |
| `terrain` | 2 | Preenche os buffers de estados de bloco com o terreno base. |
| `surface` | 3 | Aplica as regras de superfície. |
| `carvers` | 4 | Escava cavernas e cânions. |
| `features` | 5 | Posiciona elementos do terreno e peças de estruturas. |
| `initial_mobs` | 6 | Gera as primeiras criaturas do chunk. |

### PathType

Como a busca de caminhos interpreta um bloco, na mesma ordem de `PathType` no vanilla. A penalidade padrão de cada valor aparece entre parênteses.

| Valor | Número | Significado |
| --- | --- | --- |
| `blocked` | 0 | `BLOCKED`, um bloco que a criatura não pode atravessar (-1). |
| `open` | 1 | `OPEN`, ar ou um bloco que a criatura pode atravessar (0). |
| `walkable` | 2 | `WALKABLE`, um bloco aberto sobre um sólido em que a criatura pode ficar em pé (0). |
| `walkable_door` | 3 | `WALKABLE_DOOR` (0). |
| `drop_down` | 4 | `DROP_DOWN`, um alçapão, uma vitória-régia ou uma gotejafolha grande (0). |
| `powder_snow` | 5 | `POWDER_SNOW` (-1). |
| `on_top_of_powder_snow` | 6 | `ON_TOP_OF_POWDER_SNOW`, um bloco aberto acima de neve fofa (0). |
| `fence` | 7 | `FENCE`, uma cerca, um muro ou um portão de cerca fechado (-1). |
| `lava` | 8 | `LAVA` (-1). |
| `water` | 9 | `WATER` (8). |
| `water_border` | 10 | `WATER_BORDER`, um bloco aberto ao lado da água (8). |
| `rail` | 11 | `RAIL` (0). |
| `unpassable_rail` | 12 | `UNPASSABLE_RAIL` (-1). |
| `fire_in_neighbor` | 13 | `FIRE_IN_NEIGHBOR`, um bloco aberto ao lado de fogo ou lava (8). |
| `fire` | 14 | `FIRE`, fogo, lava, um bloco de magma, um caldeirão com lava ou uma fogueira acesa (16). |
| `damaging_in_neighbor` | 15 | `DAMAGING_IN_NEIGHBOR`, um bloco aberto ao lado de um que causa dano (8). |
| `damaging` | 16 | `DAMAGING`, um cacto ou arbusto de frutas doces (-1). |
| `door_open` | 17 | `DOOR_OPEN` (0). |
| `door_wood_closed` | 18 | `DOOR_WOOD_CLOSED`, uma porta fechada que pode ser aberta à mão (-1). |
| `door_iron_closed` | 19 | `DOOR_IRON_CLOSED`, uma porta fechada que não pode ser aberta à mão (-1). |
| `breach` | 20 | `BREACH`, ar acima da água por onde um golfinho pode saltar (4). |
| `leaves` | 21 | `LEAVES` (-1). |
| `sticky` | 22 | `STICKY`, um bloco de mel (8). |
| `avoid_in_air` | 23 | `AVOID_IN_AIR`, cacau (0). |
| `damage_cautious` | 24 | `DAMAGE_CAUTIOUS`, uma rosa do Wither ou um espeleotema pontiagudo (0). |
| `on_top_of_drop_down` | 25 | `ON_TOP_OF_DROP_DOWN`, um bloco aberto acima de um bloco pelo qual se pode cair (0). |
| `big_mobs_close_to_danger` | 26 | `BIG_MOBS_CLOSE_TO_DANGER` (4). |

### HitCooldown

Como um golpe lida com a recarga de dano da vítima. É a resposta da operação `invulnerability` de `combat`.

| Valor | Número | Significado |
| --- | --- | --- |
| `ignore` | 0 | Nenhum: o golpe é descartado. |
| `excess` | 1 | Apenas o dano que excede o do golpe que iniciou a recarga, sem repulsão, animação de dano ou nova recarga. |
| `full` | 2 | Aplica todo o dano, com repulsão e animação de dano, e inicia uma nova recarga. |

### KnockbackKind

O que empurra a vítima na operação `knockback` de `combat`.

| Valor | Número | Significado |
| --- | --- | --- |
| `hurt` | 0 | O repulsão do próprio dano, de 0,4 na direção oposta à origem do dano ou no sentido do projétil. Uma estocada de lança também causa esse efeito. |
| `attack` | 1 | A repulsão adicional de um ataque corpo a corpo, causada por `attack_knockback`, pela arma ou corrida do atacante, ou pela investida de uma cabra ou de um náutilo. |
| `sweep` | 2 | O impulso que um ataque de varredura aplica a cada entidade atingida. |
| `shield` | 3 | O impulso que o jogador recebe de um golpe parcialmente bloqueado pelo escudo. |
| `projectile` | 4 | A repulsão de uma flecha ou de um tridente causada pela arma. |
| `explosion` | 5 | O impulso de uma explosão. |

### BlockRuleAction

O que um bloco faz em vez de executar seu próprio código, a `action` de uma `BlockRuleAnswer`.

| Valor | Número | Significado |
| --- | --- | --- |
| `vanilla` | 0 | O código do próprio sistema roda, como se nenhum provedor o assumisse. |
| `keep` | 1 | Nada roda e o bloco permanece como está. |
| `set` | 2 | O bloco assume o estado indicado na resposta e nada mais é executado. |

## Layouts {#layouts}

Layouts são registros fixos little-endian, iguais em C, Calx e WASM. Deslocamentos e tamanhos são em bytes.

### Uuid

A UUID as its two halves, as Java's `UUID` holds it. 16 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `most` | `u64` | 0 | The most significant 64 bits. |
| `least` | `u64` | 8 | The least significant 64 bits. |

### BlockPos

A block position. 12 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `x` | `i32` | 0 | X. |
| `y` | `i32` | 4 | Y. |
| `z` | `i32` | 8 | Z. |

### Vec3

A position or vector. 24 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | X. |
| `y` | `f64` | 8 | Y. |
| `z` | `f64` | 16 | Z. |

### Location

A world, a position and a rotation. 40 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `f64` | 8 | X. |
| `y` | `f64` | 16 | Y. |
| `z` | `f64` | 24 | Z. |
| `yaw` | `f32` | 32 | Yaw, in degrees. |
| `pitch` | `f32` | 36 | Pitch, in degrees. |

### BlockBox

A box of blocks, both corners inclusive. Bulk block buffers hold one `u32` state per block, in Y, then Z, then X order. 24 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `min_x` | `i32` | 0 | The lowest X. |
| `min_y` | `i32` | 4 | The lowest Y. |
| `min_z` | `i32` | 8 | The lowest Z. |
| `max_x` | `i32` | 12 | The highest X. |
| `max_y` | `i32` | 16 | The highest Y. |
| `max_z` | `i32` | 20 | The highest Z. |

### EntitySnapshot

An entity as it was when the call was made. 96 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `kind` | `u64` | 8 | The entity type's `registry_entry` handle. |
| `uuid_most` | `u64` | 16 | The most significant half of its UUID. |
| `uuid_least` | `u64` | 24 | The least significant half of its UUID. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y. |
| `z` | `f64` | 48 | Z. |
| `vx` | `f64` | 56 | Velocity along X, in blocks per tick. |
| `vy` | `f64` | 64 | Velocity along Y, in blocks per tick. |
| `vz` | `f64` | 72 | Velocity along Z, in blocks per tick. |
| `yaw` | `f32` | 80 | Yaw, in degrees. |
| `pitch` | `f32` | 84 | Pitch, in degrees. |
| `health` | `f32` | 88 | Health, or 0 for an entity that isn't living. |
| `flags` | `u32` | 92 | Bits: 1 on ground, 2 sneaking, 4 sprinting, 8 on fire, 16 invisible, 32 glowing, 64 living, 128 a player. |

### PlayerInfo

A player in the directory, as of the start of the tick. 88 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | The player's handle. |
| `world` | `u64` | 8 | The world they're in. |
| `uuid_most` | `u64` | 16 | The most significant half of their UUID. |
| `uuid_least` | `u64` | 24 | The least significant half of their UUID. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y. |
| `z` | `f64` | 48 | Z. |
| `game_mode` | `u32` | 56 | Their `GameMode`. |
| `ping_ms` | `u32` | 60 | Their latency, in milliseconds. |
| `name_len` | `u32` | 64 | How many bytes of `name` are used. |
| `name` | `u8[16]` | 68 | Empty if the name does not fit in 16 ASCII bytes. Use `player_name` for the full name. |
| `reserved` | `u32` | 84 | Zero. |

### ChunkSection

A 16x16x16 chunk section in bulk: runtime block-state IDs and biome indexes, as they cross the ABI once per section. 16648 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `states` | `u32[4096]` | 0 | Block-state IDs, at index `(y * 16 + z) * 16 + x`. |
| `biomes` | `u32[64]` | 16384 | Biome runtime IDs per 4x4x4 cell, at index `(y * 4 + z) * 4 + x`. |
| `non_air` | `u32` | 16640 | How many states aren't air. The host recounts it on write. |
| `reserved` | `u32` | 16644 | Zero. |

### StageInfo

The chunk stage a worldgen invocation works on. 40 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `dimension` | `u64` | 8 | The dimension type's `registry_entry` handle. |
| `chunk_x` | `i32` | 16 | The chunk's X. |
| `chunk_z` | `i32` | 20 | The chunk's Z. |
| `min_y` | `i32` | 24 | The world's lowest block Y. |
| `height` | `i32` | 28 | The world's height in blocks. |
| `stage` | `u32` | 32 | The `WorldgenStage`. |
| `reserved` | `u32` | 36 | Zero. |

### Abilities

A player's abilities, as vanilla keeps them and sends them in its player abilities packet. 12 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bits: 1 invulnerable, 2 flying, 4 may fly, 8 builds instantly (creative). |
| `fly_speed` | `f32` | 4 | Flying speed; vanilla's default is 0.05. |
| `walk_speed` | `f32` | 8 | Walking speed; vanilla's default is 0.1. |

### BlockTickCall

A custom block's `tick` or `random_tick` callback, after the 4-byte callback bit. 24 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |

### BlockNeighborCall

A custom block's `neighbor` callback, after the 4-byte callback bit. 40 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `source` | `u64` | 24 | The `registry_entry` handle of the block whose change this is, as vanilla's `neighborChanged` gets it. |
| `moved` | `u32` | 32 | 1 where a piston moved it, else 0. |
| `orientation` | `u32` | 36 | The index of the vanilla `Orientation` the update came with, `getIndex`, from 0 to 47, where the world has `redstone_experiments`; else 4294967295, `u32` max. |

### BlockUseCall

A custom block's `use` callback, after the 4-byte callback bit. 72 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `player` | `u64` | 24 | The player's handle. |
| `hand` | `u32` | 32 | 0 for the main hand, 1 for the off hand. |
| `face` | `u32` | 36 | The face clicked: 0 down, 1 up, 2 north, 3 south, 4 west, 5 east. |
| `flags` | `u32` | 40 | Bits: 1 sneaking, 2 an item in that hand. |
| `reserved` | `u32` | 44 | Zero. |
| `hit_x` | `f64` | 48 | Where the click hit, X. |
| `hit_y` | `f64` | 56 | Where the click hit, Y. |
| `hit_z` | `f64` | 64 | Where the click hit, Z. |

### BlockBreakCall

A custom block's `break` callback, after the 4-byte callback bit. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The runtime block-state ID it had. |
| `player` | `u64` | 24 | The player's handle. |

### BlockPlaceCall

A custom block's `place` callback, after the 4-byte callback bit. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `old` | `u32` | 24 | The runtime block-state ID it replaced. |
| `moved` | `u32` | 28 | 1 where a piston moved it, else 0. |

### EntityTickCall

A custom entity's `tick` callback, after the 4-byte callback bit. 48 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `x` | `f64` | 16 | X. |
| `y` | `f64` | 24 | Y. |
| `z` | `f64` | 32 | Z. |
| `ticks` | `u32` | 40 | How many ticks it has lived, this one included. |
| `reserved` | `u32` | 44 | Zero. |

### EntityInteractCall

A custom entity's `interact` callback, after the 4-byte callback bit. 56 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `player` | `u64` | 16 | The player's handle. |
| `hand` | `u32` | 24 | 0 for the main hand, 1 for the off hand. |
| `flags` | `u32` | 28 | Bits: 1 the point below is set, 2 sneaking. |
| `x` | `f64` | 32 | Where the player clicked on it, from its position, X. |
| `y` | `f64` | 40 | Where the player clicked on it, from its position, Y. |
| `z` | `f64` | 48 | Where the player clicked on it, from its position, Z. |

### EntityPhysicsCall

A custom entity's `physics` callback, after the 4-byte callback bit. Not called yet. 72 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `x` | `f64` | 16 | X. |
| `y` | `f64` | 24 | Y. |
| `z` | `f64` | 32 | Z. |
| `vx` | `f64` | 40 | Motion along X, in blocks per tick. |
| `vy` | `f64` | 48 | Motion along Y, in blocks per tick. |
| `vz` | `f64` | 56 | Motion along Z, in blocks per tick. |
| `flags` | `u32` | 64 | Bits: 1 on ground. |
| `reserved` | `u32` | 68 | Zero. |

### EntityCollideCall

A custom entity's `collide` callback, after the 4-byte callback bit. Not called yet. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `other` | `u64` | 16 | The other entity's handle. |
| `other_kind` | `u64` | 24 | The other entity's type, its `registry_entry` handle. |

### EntityHurtCall

A custom entity's `hurt` callback, after the 4-byte callback bit. Not called yet. 40 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `damage_type` | `u64` | 16 | The damage type's `registry_entry` handle. |
| `attacker` | `u64` | 24 | The attacker's handle, or 0 for none. |
| `amount` | `f32` | 32 | The damage. |
| `reserved` | `u32` | 36 | Zero. |

### DamageSource

What a hit's damage came from, as `combat` ops get it. 56 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `damage_type` | `u64` | 0 | The damage type's `registry_entry` handle. |
| `attacker` | `u64` | 8 | The entity it's credited to, `getEntity`, as an entity handle; 0 for none. |
| `direct` | `u64` | 16 | The entity that dealt it, `getDirectEntity`, such as an arrow, as an entity handle; 0 for none. |
| `x` | `f64` | 24 | X of where it came from, `getSourcePosition`, where `flags` has 512. |
| `y` | `f64` | 32 | Y of where it came from. |
| `z` | `f64` | 40 | Z of where it came from. |
| `flags` | `u32` | 48 | Bits, from its damage type's tags: 1 bypasses armor, 2 bypasses effects, 4 bypasses resistance, 8 bypasses enchantments, 16 bypasses the damage cooldown, 32 a projectile, 64 an explosion, 128 no knockback, 256 scales with difficulty; and 512 it has a source position. |
| `reserved` | `u32` | 52 | Zero. |

### DamageIn

What `combat`'s `damage` op works from: vanilla's inputs to its armor, Resistance, protection and witch reductions, with what vanilla draws for them already drawn. 28 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | The damage reaching armor, after the hurt's own changes and the damage cooldown. |
| `armor` | `f32` | 4 | The victim's armor after the hit's wear, its `armor` attribute rounded down, also where the damage bypasses armor. |
| `toughness` | `f32` | 8 | Its `armor_toughness` attribute after the hit's wear. |
| `armor_share` | `f32` | 12 | Where `flags` has 1, the share of the damage armor takes after the weapon's `armor_effectiveness` effects, from 0 to 1, as drawn; vanilla's armor formula applies otherwise. |
| `protection` | `f32` | 16 | The protection its enchanted equipment gives against the damage, as drawn; 0 where vanilla draws none, as where Resistance took all of it. |
| `resistance` | `i32` | 20 | The amplifier of its Resistance effect, -1 for none. |
| `flags` | `u32` | 24 | Bits: 1 `armor_share` holds the weapon's armor effectiveness, 2 the victim is a witch, 4 it hurt itself, 8 the damage type is in `#witch_resistant_to`. |

### CooldownIn

What `combat`'s `invulnerability` op works from: a hit and its victim's damage cooldown. 12 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | The hit's damage, after the hurt's own changes. |
| `last_hurt` | `f32` | 4 | The damage of the hit that began the cooldown, `lastHurt`. |
| `cooldown` | `i32` | 8 | The ticks of cooldown left, `invulnerableTime`. |

### CooldownOut

What `combat`'s `invulnerability` op answers. 8 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `outcome` | `u32` | 0 | The `HitCooldown`. |
| `cooldown` | `i32` | 4 | For `full`, the cooldown to start, from 0 to 1200 ticks; vanilla's is 20. Ignored otherwise. |

### KnockbackIn

What `combat`'s `knockback` op works from: vanilla's inputs to its push, with the way vanilla draws for it already drawn. 48 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `strength` | `f64` | 0 | How hard vanilla pushes before the victim's resistance: 0.4 for `hurt` and `sweep`, the attack's for `attack`, 0.5 for `shield`, six tenths of the weapon's knockback for `projectile`, and for `explosion`, how near its middle the victim is, times how much of the victim it sees, times its knockback multiplier, as a wind charge sets it. |
| `resistance` | `f64` | 8 | What the victim resists of it: its `knockback_resistance` attribute, or for `explosion` its `explosion_knockback_resistance` as the explosion's hurt left it. |
| `x` | `f64` | 16 | X of the way. For `hurt`, `attack`, `sweep` and `shield`, the way across it's pushed back from, as vanilla's `knockback` takes it, not a unit long; for `projectile`, the arrow's motion across; for `explosion`, a unit long away from the middle, or zero. |
| `y` | `f64` | 24 | Y of the way: for `explosion`, else 0. |
| `z` | `f64` | 32 | Z of the way. |
| `kind` | `u32` | 40 | The `KnockbackKind`. |
| `flags` | `u32` | 44 | Bits: 1 vanilla drew the way from the victim's random, as it does where the way it was given has `x * x + z * z` under 1.0E-5 and resistance leaves a push. |

### BlockRuleAnswer

What `block_rules`' `neighbor_changed` op answers. 8 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | The `BlockRuleAction`. |
| `state` | `u32` | 4 | For `set`, the runtime block-state ID the block becomes. Ignored otherwise. |
