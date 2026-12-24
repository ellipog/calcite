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

### ChunkLayer

O que `chunk_layer` lê de um chunk.

| Valor | Número | Significado |
| --- | --- | --- |
| `biomes` | 0 | Os biomas dele. |
| `sky_light` | 1 | A luz do céu nele. |
| `block_light` | 2 | A luz dos blocos nele. |
| `blocks` | 3 | Os blocos dele. |

### BlockMirror

A direção em que a seleção de blocos será espelhada antes da rotação.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | Não espelha a seleção. |
| `left_right` | 1 | Inverte o eixo Z, trocando norte e sul. |
| `front_back` | 2 | Inverte o eixo X, trocando leste e oeste. |

### BlockRotation

A rotação em torno do eixo Y, vista de cima.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | Sem rotação. |
| `clockwise_90` | 1 | Gira 90° no sentido horário, do norte para o leste. |
| `clockwise_180` | 2 | Gira 180°. |
| `counterclockwise_90` | 3 | Gira 90° no sentido anti-horário, do norte para o oeste. |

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

### CommandAnswer

O que a chamada de um comando de um plugin retorna quando não falha.

| Valor | Número | Significado |
| --- | --- | --- |
| `done` | 0 | Foi executado, como diz qualquer outro valor de zero ou mais. |
| `unknown` | 1313820229 | Esse comando não existe para quem o digitou, que recebe a resposta do próprio servidor a um comando desconhecido. É um número que ninguém retorna por acaso. |
| `threw` | 1414025815 | Uma exceção saiu dele. Quem deu o comando mais externo em execução é avisado de que ele falhou, com a saída da chamada como motivo, e o que ainda espera na fila é descartado, como quando um comando do próprio jogo lança uma exceção. |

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
| `not_op` | 6 | Todos os jogadores que não são operadores. |

### DataOwner

A que um registro armazenado pertence e o que ele acompanha (D36).

| Valor | Número | Significado |
| --- | --- | --- |
| `global` | 0 | A instância global do plugin. A chave é 0. |
| `player` | 1 | Um jogador, identificado pelo handle e armazenado pelo UUID. |
| `entity` | 2 | Uma entidade, identificada pelo handle e armazenada pelo UUID. A entidade de um jogador é o jogador. Seus registros salvos são removidos quando ela morre, some por despawn ou é descartada, e ficam quando ela é descarregada. |
| `chunk` | 3 | Um chunk identificado pelo seu handle, que se move com as divisões e fusões de regiões. |
| `world` | 4 | Um mundo, identificado pelo seu handle. |

### Lifetime

Quanto tempo dura um registro armazenado.

| Valor | Número | Significado |
| --- | --- | --- |
| `saved` | 0 | É salvo junto ao mundo nos salvamentos automáticos e no desligamento, e também no diário de resgate. |
| `session` | 1 | Fica na memória até seu jogador sair, sua entidade sumir ou ser descarregada, seu chunk ou mundo ser descarregado ou o servidor parar, e é preservado nas reinicializações a quente. |

### TaskOwner

O que uma tarefa agendada acompanha. Quando dispara, executa na região em que seu dono estiver.

| Valor | Número | Significado |
| --- | --- | --- |
| `global` | 0 | A instância global. A chave é 0. |
| `player` | 1 | Um jogador, descartado ao sair do servidor. |
| `entity` | 2 | Uma entidade; a tarefa é descartada quando a entidade some ou é descarregada. A entidade de um jogador é o jogador. |
| `chunk` | 3 | Um chunk; a tarefa é descartada quando o chunk é descarregado. Uma execução que vence enquanto o chunk não está totalmente carregado é pulada. |

### MessageTarget

O destino de uma mensagem. As mensagens são entregues na barreira, em ordem crescente de ID do remetente e depois por ordem de envio (D50).

| Valor | Número | Significado |
| --- | --- | --- |
| `global` | 0 | A instância global do plugin. A chave é 0. |
| `player` | 1 | A região onde está um jogador. |
| `entity` | 2 | A região onde está uma entidade. A mensagem é descartada se até lá a entidade tiver sumido ou sido descarregada. |
| `chunk` | 3 | A região que contém um chunk. A mensagem é descartada se até lá o chunk não estiver carregado, a menos que as flags peçam para carregá-lo. |

### ProviderMode

Como um provedor assume um sistema do jogo.

| Valor | Número | Significado |
| --- | --- | --- |
| `wrap` | 0 | Envolve o próximo provedor, que pode ser chamado com `provider_call_next`. As camadas são combinadas por ordem de prioridade. |
| `replace` | 1 | Substitui completamente o sistema para seu alvo. Só um plugin vence por alvo. Conflitos são registrados no log e informados aos operadores pelo chat. |

### WorldOpenState

Estado da abertura de um mundo dinâmico na última barreira de tick.

| Valor | Número | Significado |
| --- | --- | --- |
| `pending` | 0 | Ainda não foi publicado. |
| `ready` | 1 | Publicado e disponível. |
| `failed` | 2 | O mundo não foi aberto. |

### AccessList

Uma lista que diz quem pode entrar ou o que pode fazer.

| Valor | Número | Significado |
| --- | --- | --- |
| `operators` | 0 | Os operadores. |
| `whitelist` | 1 | A lista de permissões. |
| `bans` | 2 | Os jogadores banidos. |
| `ip_bans` | 3 | Os endereços IP banidos. |

### VirtualKind

Os tipos de objetos que só existem em pacotes.

| Valor | Número | Significado |
| --- | --- | --- |
| `fake_block` | 0 | Blocos exibidos no lugar dos reais. |
| `fake_entity` | 1 | Uma entidade que só existe em pacotes, incluindo entidades de exibição. |
| `hologram` | 2 | Linhas de texto que flutuam em uma posição. |
| `boss_bar` | 3 | Uma barra de chefe. |
| `scoreboard` | 4 | Um objetivo na barra lateral com pontuações configuráveis, na lista ou abaixo do nome, ou uma equipe com regras para quem a vê, sem alterar o placar do mundo. |
| `tab_list` | 5 | Uma entrada sintética, o cabeçalho e o rodapé, ou uma lista de jogadores ocultos para quem a vê. |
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

### PackSource

A partir do que `resource_pack_publish` cria o pacote.

| Valor | Número | Significado |
| --- | --- | --- |
| `file` | 0 | Um zip pronto em `plugins/<id>/files/`, servido exatamente como está. |
| `folder` | 1 | Uma pasta em `plugins/<id>/files/`, que o Calcite compacta. Nomes que começam com ponto ficam de fora. |
| `zip` | 2 | Os bytes de um zip pronto, servidos exatamente como estão. |
| `entries` | 3 | Arquivos que o Calcite compacta: um composto NBT sem nome de cada caminho no pacote, como `assets/minecraft/lang/en_us.json`, para seus bytes em um array de bytes. |

### SocketKind

Os tipos de sockets assíncronos.

| Valor | Número | Significado |
| --- | --- | --- |
| `tcp` | 0 | Uma conexão TCP. |
| `udp` | 1 | Um socket UDP. |
| `websocket` | 2 | Uma conexão WebSocket. |
| `tls` | 3 | Uma conexão TCP cifrada com TLS, a um servidor cujo certificado é sempre verificado. Certificados em PEM depois de uma quebra de linha no endereço substituem os do sistema. |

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

### FrameDirection

Valores de direção empacotados em `(target >> 8) & 0xFF` para invocações `CallKind.frame`.

| Valor | Número | Significado |
| --- | --- | --- |
| `serverbound` | 0 | Do cliente para o servidor. |
| `clientbound` | 1 | Do servidor para o cliente. |
| `closed` | 2 | A conexão foi fechada. A invocação é somente leitura; chamadas net mutáveis retornam `wrong_phase`. |
| `accepted` | 3 | Login aceito antes da configuração ou da espera por confirmação. O ID do pacote é zero. A entrada é o perfil NBT final com `name`, `uuid` (IntArray) e `properties` opcionais. Responda com `frame_emit` na direção `clientbound`; `frame_emit` `serverbound`, `packet_cancel`, `packet_replace`, `frame_replace`, `connection_protocol_set`, `registry_remap_fallback`, `async_http` e `async_sql` retornam `wrong_phase`. |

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
| `callback` | 11 | Um callback de um bloco personalizado ou tipo de entidade personalizado, indicado em `callbacks`. É chamado no plugin que registrou o tipo. O alvo é o handle da entrada do tipo no registro. A entrada é o bit de `BlockCallback` ou `EntityCallback` em um u32 little-endian, seguido do layout indicado pelo callback. Executa na thread do tick, na região do bloco ou da entidade e dentro do orçamento do tick. `use`, `break` e `interact` executam quando o jogador age, o `tick` da entidade e depois o `physics` dela no fim do seu turno, o `hurt` dela após a cadeia de combate e `neighbor`, `place`, `tick` e `random_tick` do bloco no fim da etapa que os provocou, na ordem em que ocorreram. Pode ler e definir os blocos da região. A resposta pode ser vazia. Para `use` e `interact`, pode retornar um byte: 1 indica que o plugin tratou a ação, então o código do modelo não roda. Para `hurt`, pode retornar um byte: 1 aceita o golpe. Para `physics`, pode retornar um `Vec3`. Para `neighbor`, `tick`, `random_tick` e `place`, pode retornar um u32 little-endian com um atraso de 1 a 72000 ticks para agendar um tick naquela posição, se o bloco continuar no mesmo estado. Qualquer outra resposta é uma falha. Uma chamada que falha não faz mais nada. |
| `dialog` | 12 | A primeira resposta válida do jogador a um diálogo virtual é enviada apenas ao plugin proprietário e processada no orçamento do cliente. O alvo é o handle do objeto virtual. A entrada é um composto NBT com `player` (um Long com o handle do jogador), `button` (um Int com índice a partir de zero) e `fields` (um composto com os campos do diálogo por nome: uma String não confiável para uma caixa de texto, o ID escolhido como String para uma escolha, 0 ou 1 como Byte para uma caixa de seleção e um Float para um controle deslizante). O retorno é um status, não um pacote. |
| `service_undo` | 13 | Uma chamada a um serviço que optou pela notificação foi desfeita. O aviso é entregue após a chamada externa terminar, no escopo da chamada original, com seu handle de serviço e sua entrada. |
| `frame` | 14 | Um quadro bruto de protocolo em uma conexão reivindicada por este plugin com `connection_translate`, ou seu aviso de fechamento ou de login aceito. `target` empacota o estado do protocolo (`target & 0xFF`), `FrameDirection` (`(target >> 8) & 0xFF`: 0 servidor, 1 cliente, 2 fechada, 3 aceita) e o ID do pacote na rede (`target >> 16`, ou 0 em `closed` e `accepted`). A entrada (`packet_read` ou `invocation_input`) é o corpo do pacote sem comprimento nem ID, vazio em `closed`, ou o perfil NBT final em `accepted`. Use `packet_cancel` para descartar, `packet_replace` para manter o mesmo ID com novo corpo, `frame_replace` para trocar ID e corpo, e `frame_emit` para emitir quadros extras em qualquer direção (somente `clientbound` em `accepted`). Em `closed`, a chamada é somente leitura. Se uma chamada `frame` falhar, o Calcite falha em modo fechado e desconecta o cliente. |

### TranslateFlag

Opções passadas para `connection_translate` ao reivindicar uma conexão para tradução de quadros brutos. Um conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `own_login` | 1 | O plugin assume a troca de login na rede no lugar do fluxo X25519 26.4.1 do Calcite. O Calcite encaminha todos os quadros de login recebidos para chamadas `frame` e aguarda `connection_login_complete` ou `connection_disconnect`. |
| `connection_heap` | 2 | Apenas para o SDK nativo do Calx. `calcite.abi.connection_frame` mantém o estado em um heap privado por conexão (limitado a 256 heaps de conexão ativos no servidor) com o limite de heap do plugin. O heap é liberado ao fechar, em caso de falha ou ao descarregar o plugin. Outros ambientes retornam unsupported. |
| `notify_accepted` | 4 | Requer `own_login`. Solicita um aviso `accepted` após todas as verificações de acesso e a espera pela conexão anterior. Nenhum aviso em caso de recusa. |
| `legacy_login` | 8 | O Calcite autentica os clientes traduzidos das versões estáveis de 1.8 a 26.3 com a troca de chaves de cada protocolo. Incompatível com `own_login`. |
| `resume` | 16 | O plugin consegue assumir a conexão de novo em play depois de uma reinicialização a quente, então o jogador continua conectado. O processo novo mostra outra vez aos plugins o handshake do cliente. Quem reivindica a conexão com esta opção recebe quadros de `play` para o cliente que tiram as barras de chefe e a lista de jogadores, e depois `start_configuration`, a configuração e o `login` como para um jogador novo. `connection_state_read` devolve o que o plugin com o mesmo ID salvou por último no processo antigo. Sem esta opção o jogador precisa entrar de novo. |

### EventFlag

O que `event_flags` informa sobre o evento atual. Um conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `cancellable` | 1 | O manipulador pode cancelá-lo. Sem este bit, `event_cancel` retorna `denied`. Mesmo assim, um veto em `player_break_check` ou `block_break_check` não pode ser desfeito. |
| `writable` | 2 | O manipulador pode alterar pelo menos um dos campos. `event_set_field` ainda pode recusar outro, como `drops` de `block_break` depois que algum item já apareceu. |
| `cancelled` | 4 | Está cancelado até o momento, como informa `event_cancelled`. |

### ParticleFlag

Como `particle_show` mostra uma partícula. Um conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `force` | 1 | Como `/particle` com `force`: a até 512 blocos, e também para jogadores que reduziram as partículas. Sem este bit, um cliente não mostra as que estão a mais de 32 blocos. |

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
| `physics` | 2 | Seu movimento e sua física. A entrada é `EntityPhysicsCall`. Roda depois de `tick`; retorna um `Vec3` para mover a entidade com colisões, ou nada para deixá-la no lugar. |
| `collide` | 4 | A colisão com outras entidades. A entrada é `EntityCollideCall`. Só informa sobreposições; não empurra. |
| `interact` | 8 | A interação de um jogador com a entidade, antes da lógica do modelo. A entrada é `EntityInteractCall`. |
| `hurt` | 16 | O dano que recebe. A entrada é `EntityHurtCall`. Roda após a cadeia de combate; 1 aceita o golpe e 0 ou nenhuma resposta o ignora. |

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

Por que um jogador se moveu. Hoje `player_move_block` só informa `walk`.

| Valor | Número | Significado |
| --- | --- | --- |
| `walk` | 0 | O movimento do próprio jogador. |
| `teleport` | 1 | Um teletransporte. |
| `vehicle` | 2 | Um veículo em que o jogador está montado. |
| `pushed` | 3 | Empurrado por uma entidade, um pistão ou pela água. |

### TeleportCause

Por que um jogador é teletransportado fora do renascimento.

| Valor | Número | Significado |
| --- | --- | --- |
| `command` | 0 | Um comando do servidor. |
| `plugin` | 1 | Uma chamada de teletransporte de jogador feita por um plugin. |
| `portal` | 2 | Viagem por um portal. |
| `ender_pearl` | 3 | A aterrissagem de uma pérola de ender. |
| `chorus_fruit` | 4 | Comer uma fruta do coro. |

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

### ResourcePackAction

Estado de um pacote de recursos informado pelo cliente.

| Valor | Número | Significado |
| --- | --- | --- |
| `successfully_loaded` | 0 | O pacote foi carregado. |
| `declined` | 1 | Recusou o pacote. |
| `failed_download` | 2 | O download falhou. |
| `accepted` | 3 | Aceitou a oferta. |
| `downloaded` | 4 | O download terminou. |
| `invalid_url` | 5 | A URL era inválida. |
| `failed_reload` | 6 | Falhou ao carregar o pacote baixado. |
| `discarded` | 7 | Descartou o pacote. |

### VirtualInteractAction

O que o jogador tentou fazer com uma entidade falsa.

| Valor | Número | Significado |
| --- | --- | --- |
| `attack` | 0 | Um ataque. |
| `interact` | 1 | Um uso com qualquer uma das mãos. |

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
| `surface_and_carvers` | 3 | Aplica as regras de superfície combinadas e escava cavernas e cânions. O valor 4 não representa uma etapa separada. |
| `features` | 5 | Posiciona elementos do terreno e peças de estruturas. |
| `initial_mobs` | 6 | Gera as primeiras criaturas do chunk. Um wrapper pode manter ou suprimir o surgimento de criaturas do jogo base e adicionar entidades, mas não pode inspecionar nem modificar as criaturas do jogo base. |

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

### VirtualMenuPhase

O que aconteceu com um menu virtual monitorado.

| Valor | Número | Significado |
| --- | --- | --- |
| `opened` | 0 | O menu foi aberto. |
| `click` | 1 | O menu atual recebeu um clique que não foi cancelado. |
| `closed` | 2 | A visualização foi fechada e não é mais válida. |
| `rejected` | 3 | O menu solicitado não foi aberto. |

### VisibilityProfile

Quanto `hide-ores-raycast` mostra a um jogador, para `player_set_visibility_profile`. Um perfil sempre mostra menos que as configurações do operador, nunca mais. Versões futuras podem acrescentar outros.

| Valor | Número | Significado |
| --- | --- | --- |
| `ordinary` | 0 | As configurações do operador. |
| `strict_rays` | 1 | As linhas partem de onde estão os olhos do jogador, e não de onde estarão em breve. |

### DataFolderKind

O que é um caminho na pasta de dados do plugin.

| Valor | Número | Significado |
| --- | --- | --- |
| `file` | 0 | Um arquivo. |
| `folder` | 1 | Uma pasta. |

### SoundCategory

O controle de volume com que o cliente toca um som.

| Valor | Número | Significado |
| --- | --- | --- |
| `master` | 0 | Só o volume principal. |
| `music` | 1 | Música. |
| `record` | 2 | Toca-discos e blocos musicais. |
| `weather` | 3 | Clima. |
| `block` | 4 | Blocos. |
| `hostile` | 5 | Criaturas hostis. |
| `neutral` | 6 | Criaturas amigáveis. |
| `player` | 7 | Jogadores. |
| `ambient` | 8 | Ambiente. |
| `voice` | 9 | Voz e fala. |
| `ui` | 10 | A interface. |

### AsyncWaitEnd

O que encerrou um `async_wait`.

| Valor | Número | Significado |
| --- | --- | --- |
| `result` | 0 | Uma das operações do plugin tem um resultado, ou um socket uma mensagem. |
| `time_up` | 1 | Nada chegou no tempo pedido. |
| `limit` | 2 | Nada chegou no tempo que o servidor tem para isso. |
| `nothing` | 3 | O plugin não tem nenhuma operação em andamento, então nada pode chegar. |

## Layouts {#layouts}

Layouts são registros fixos little-endian, iguais em C, Calx e WASM. Deslocamentos e tamanhos são em bytes.

### Uuid

Um UUID em duas metades, como o `UUID` do Java o armazena. 16 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `most` | `u64` | 0 | Os 64 bits mais significativos. |
| `least` | `u64` | 8 | Os 64 bits menos significativos. |

### BlockPos

Uma posição de bloco. 12 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `x` | `i32` | 0 | Coordenada X. |
| `y` | `i32` | 4 | Coordenada Y. |
| `z` | `i32` | 8 | Coordenada Z. |

### Vec3

Uma posição ou um vetor. 24 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Coordenada X. |
| `y` | `f64` | 8 | Coordenada Y. |
| `z` | `f64` | 16 | Coordenada Z. |

### Location

Um mundo, uma posição e uma rotação. 40 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O handle do mundo. |
| `x` | `f64` | 8 | Coordenada X. |
| `y` | `f64` | 16 | Coordenada Y. |
| `z` | `f64` | 24 | Coordenada Z. |
| `yaw` | `f32` | 32 | Ângulo de rotação horizontal, em graus. |
| `pitch` | `f32` | 36 | Ângulo de inclinação vertical, em graus. |

### BlockBox

Um volume retangular de blocos que inclui os dois cantos. Os buffers de blocos em lote contêm um estado `u32` por bloco, na ordem Y, Z e X. 24 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `min_x` | `i32` | 0 | O valor mínimo de X. |
| `min_y` | `i32` | 4 | O valor mínimo de Y. |
| `min_z` | `i32` | 8 | O valor mínimo de Z. |
| `max_x` | `i32` | 12 | O valor máximo de X. |
| `max_y` | `i32` | 16 | O valor máximo de Y. |
| `max_z` | `i32` | 20 | O valor máximo de Z. |

### EntitySnapshot

Uma entidade como estava no momento da chamada. 96 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | O handle da entidade. |
| `kind` | `u64` | 8 | O handle `registry_entry` do tipo de entidade. |
| `uuid_most` | `u64` | 16 | A metade mais significativa do UUID da entidade. |
| `uuid_least` | `u64` | 24 | A metade menos significativa do UUID da entidade. |
| `x` | `f64` | 32 | Coordenada X. |
| `y` | `f64` | 40 | Coordenada Y. |
| `z` | `f64` | 48 | Coordenada Z. |
| `vx` | `f64` | 56 | Velocidade no eixo X, em blocos por tick. |
| `vy` | `f64` | 64 | Velocidade no eixo Y, em blocos por tick. |
| `vz` | `f64` | 72 | Velocidade no eixo Z, em blocos por tick. |
| `yaw` | `f32` | 80 | Ângulo de rotação horizontal, em graus. |
| `pitch` | `f32` | 84 | Ângulo de inclinação vertical, em graus. |
| `health` | `f32` | 88 | Vida, ou 0 se não for uma entidade viva. |
| `flags` | `u32` | 92 | Bits: 1 no chão, 2 agachado, 4 correndo, 8 em chamas, 16 invisível, 32 brilhando, 64 entidade viva, 128 jogador. |

### PlayerInfo

Um jogador no diretório no início do tick. 88 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | O handle do jogador. |
| `world` | `u64` | 8 | O mundo em que o jogador está. |
| `uuid_most` | `u64` | 16 | A metade mais significativa do UUID do jogador. |
| `uuid_least` | `u64` | 24 | A metade menos significativa do UUID do jogador. |
| `x` | `f64` | 32 | Coordenada X. |
| `y` | `f64` | 40 | Coordenada Y. |
| `z` | `f64` | 48 | Coordenada Z. |
| `game_mode` | `u32` | 56 | O `GameMode` do jogador. |
| `ping_ms` | `u32` | 60 | A latência do jogador em milissegundos. |
| `name_len` | `u32` | 64 | Quantos bytes de `name` são usados. |
| `name` | `u8[16]` | 68 | Vazio se o nome não couber em 16 bytes ASCII. Use `player_name` para obter o nome completo. |
| `reserved` | `u32` | 84 | Zero. |

### ChunkSection

Uma seção de chunk de 16×16×16 transferida em lote: os IDs de estado de bloco em tempo de execução e os índices de bioma cruzam a ABI uma vez por seção. 16648 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `states` | `u32[4096]` | 0 | IDs de estado de bloco, no índice `(y * 16 + z) * 16 + x`. |
| `biomes` | `u32[64]` | 16384 | IDs de bioma em tempo de execução por célula de 4×4×4, no índice `(y * 4 + z) * 4 + x`. |
| `non_air` | `u32` | 16640 | Quantos estados não são ar. O host reconta na gravação. |
| `reserved` | `u32` | 16644 | Zero. |

### BlockLook

Como é um bloco onde ele está, além do estado. 48 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `biome` | `u64` | 0 | O bioma dele, uma entrada de registro. |
| `light` | `i32` | 8 | A mais forte entre a luz do céu e a dos blocos, de 0 a 15, de noite como de dia. |
| `sky_light` | `i32` | 12 | A luz que vem do céu. |
| `block_light` | `i32` | 16 | A luz que vem dos blocos. |
| `power` | `u32` | 20 | O sinal de redstone que o bloco dá para cada lado, quatro bits cada: baixo, cima, norte, sul, oeste e leste. |
| `around` | `u32` | 24 | O sinal que o bloco ao lado de cada face dá para este, do mesmo jeito. |
| `direct_power` | `i32` | 28 | O sinal mais forte que os blocos em volta dão a ele diretamente. |
| `temperature` | `f32` | 32 | A temperatura ali, que cai com a altura. |
| `downfall` | `f32` | 36 | O quanto o bioma é úmido. |
| `stands` | `u32` | 40 | 1 se o estado perguntado pode ficar ali; senão, 0. |
| `working` | `u32` | 44 | Para um recipiente com tampa, quantos jogadores estão com ele aberto, e mais 65536 enquanto um plugin o mantém aberto. Para um canalizador, 1 enquanto está ativo. Para um sino, dois números de 16 bits: na metade baixa, há quantos ticks ele balança mais 1; na metade alta, há quantos ticks ele ressoa mais 1; cada um 0 enquanto não o faz. 0 para qualquer outro bloco. |

### StageInfo

A etapa do chunk que uma chamada de geração do mundo processa. 40 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O handle do mundo. |
| `dimension` | `u64` | 8 | O handle `registry_entry` do tipo de dimensão. |
| `chunk_x` | `i32` | 16 | A coordenada X do chunk. |
| `chunk_z` | `i32` | 20 | A coordenada Z do chunk. |
| `min_y` | `i32` | 24 | A coordenada Y de bloco mais baixa do mundo. |
| `height` | `i32` | 28 | A altura do mundo em blocos. |
| `stage` | `u32` | 32 | O valor de `WorldgenStage`. |
| `reserved` | `u32` | 36 | Zero. |

### Abilities

As habilidades de um jogador, como o vanilla as armazena e envia no pacote de habilidades do jogador. 12 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bits: 1 invulnerável, 2 em voo, 4 pode voar, 8 constrói instantaneamente (modo criativo). |
| `fly_speed` | `f32` | 4 | Velocidade de voo; o padrão do vanilla é 0,05. |
| `walk_speed` | `f32` | 8 | Velocidade de caminhada; o padrão do vanilla é 0,1. |

### BlockTickCall

Os dados do callback `tick` ou `random_tick` de um bloco personalizado, após os 4 bytes do bit do callback, ou a entrada da operação `random_tick` do provedor, após o ID da operação. 24 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O handle do mundo. |
| `x` | `i32` | 8 | Coordenada X. |
| `y` | `i32` | 12 | Coordenada Y. |
| `z` | `i32` | 16 | Coordenada Z. |
| `state` | `u32` | 20 | O ID de estado de bloco em tempo de execução. |

### BlockNeighborCall

O callback `neighbor` de um bloco personalizado, após os 4 bytes que codificam o bit do callback. 40 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O handle do mundo. |
| `x` | `i32` | 8 | Coordenada X. |
| `y` | `i32` | 12 | Coordenada Y. |
| `z` | `i32` | 16 | Coordenada Z. |
| `state` | `u32` | 20 | O ID de estado de bloco em tempo de execução. |
| `source` | `u64` | 24 | O handle `registry_entry` do bloco que mudou, tal como `neighborChanged` o recebe no vanilla. |
| `moved` | `u32` | 32 | 1 se um pistão o moveu, ou 0 caso contrário. |
| `orientation` | `u32` | 36 | O índice `getIndex` da `Orientation` do vanilla que veio com a atualização, de 0 a 47 se o mundo tiver `redstone_experiments`. Se não, 4294967295, o máximo de `u32`. |

### BlockUseCall

O callback `use` de um bloco personalizado, após os 4 bytes que codificam o bit do callback. 72 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O handle do mundo. |
| `x` | `i32` | 8 | Coordenada X. |
| `y` | `i32` | 12 | Coordenada Y. |
| `z` | `i32` | 16 | Coordenada Z. |
| `state` | `u32` | 20 | O ID de estado de bloco em tempo de execução. |
| `player` | `u64` | 24 | O handle do jogador. |
| `hand` | `u32` | 32 | 0 para a mão principal e 1 para a secundária. |
| `face` | `u32` | 36 | A face clicada: 0 para baixo, 1 para cima, 2 norte, 3 sul, 4 oeste, 5 leste. |
| `flags` | `u32` | 40 | Bits: 1 agachado, 2 segura um item nessa mão. |
| `reserved` | `u32` | 44 | Zero. |
| `hit_x` | `f64` | 48 | Coordenada X do ponto atingido pelo clique. |
| `hit_y` | `f64` | 56 | Coordenada Y do ponto atingido pelo clique. |
| `hit_z` | `f64` | 64 | Coordenada Z do ponto atingido pelo clique. |

### BlockBreakCall

O callback `break` de um bloco personalizado, após os 4 bytes que codificam o bit do callback. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O handle do mundo. |
| `x` | `i32` | 8 | Coordenada X. |
| `y` | `i32` | 12 | Coordenada Y. |
| `z` | `i32` | 16 | Coordenada Z. |
| `state` | `u32` | 20 | O ID de estado de bloco em tempo de execução que tinha. |
| `player` | `u64` | 24 | O handle do jogador. |

### BlockPlaceCall

O callback `place` de um bloco personalizado, após os 4 bytes que codificam o bit do callback. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O handle do mundo. |
| `x` | `i32` | 8 | Coordenada X. |
| `y` | `i32` | 12 | Coordenada Y. |
| `z` | `i32` | 16 | Coordenada Z. |
| `state` | `u32` | 20 | O ID de estado de bloco em tempo de execução. |
| `old` | `u32` | 24 | O ID de estado de bloco em tempo de execução que substituiu. |
| `moved` | `u32` | 28 | 1 se um pistão o moveu, ou 0 caso contrário. |

### EntityTickCall

O callback `tick` de uma entidade personalizada, após os 4 bytes que codificam o bit do callback. 48 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | O handle da entidade. |
| `world` | `u64` | 8 | O handle do mundo. |
| `x` | `f64` | 16 | Coordenada X. |
| `y` | `f64` | 24 | Coordenada Y. |
| `z` | `f64` | 32 | Coordenada Z. |
| `ticks` | `u32` | 40 | Quantos ticks a entidade viveu, incluindo o atual. |
| `reserved` | `u32` | 44 | Zero. |

### EntityInteractCall

O callback `interact` de uma entidade personalizada, após os 4 bytes que codificam o bit do callback. 56 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | O handle da entidade. |
| `world` | `u64` | 8 | O handle do mundo. |
| `player` | `u64` | 16 | O handle do jogador. |
| `hand` | `u32` | 24 | 0 para a mão principal e 1 para a secundária. |
| `flags` | `u32` | 28 | Bits: 1 o ponto indicado abaixo está definido, 2 agachado. |
| `x` | `f64` | 32 | Coordenada X do ponto clicado pelo jogador, relativa à posição da entidade. |
| `y` | `f64` | 40 | Coordenada Y do ponto clicado pelo jogador, relativa à posição da entidade. |
| `z` | `f64` | 48 | Coordenada Z do ponto clicado pelo jogador, relativa à posição da entidade. |

### EntityPhysicsCall

O callback `physics` de uma entidade personalizada, após os 4 bytes que codificam o bit do callback. Roda depois de `tick`; retorna um `Vec3` para mover a entidade com colisões, ou nada para deixá-la no lugar. 72 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | O handle da entidade. |
| `world` | `u64` | 8 | O handle do mundo. |
| `x` | `f64` | 16 | Coordenada X. |
| `y` | `f64` | 24 | Coordenada Y. |
| `z` | `f64` | 32 | Coordenada Z. |
| `vx` | `f64` | 40 | Movimento no eixo X, em blocos por tick. |
| `vy` | `f64` | 48 | Movimento no eixo Y, em blocos por tick. |
| `vz` | `f64` | 56 | Movimento no eixo Z, em blocos por tick. |
| `flags` | `u32` | 64 | Bits: 1 no chão. |
| `reserved` | `u32` | 68 | Zero. |

### EntityCollideCall

O callback `collide` de uma entidade personalizada, após os 4 bytes que codificam o bit do callback. Só informa sobreposições; não empurra. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | O handle da entidade. |
| `world` | `u64` | 8 | O handle do mundo. |
| `other` | `u64` | 16 | O handle da outra entidade. |
| `other_kind` | `u64` | 24 | O tipo da outra entidade, expresso pelo handle `registry_entry`. |

### EntityHurtCall

O callback `hurt` de uma entidade personalizada, após os 4 bytes que codificam o bit do callback. Roda após a cadeia de combate; 1 aceita o golpe e 0 ou nenhuma resposta o ignora. 40 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | O handle da entidade. |
| `world` | `u64` | 8 | O handle do mundo. |
| `damage_type` | `u64` | 16 | O handle `registry_entry` do tipo de dano. |
| `attacker` | `u64` | 24 | O handle do atacante, ou 0 se não houver atacante. |
| `amount` | `f32` | 32 | A quantidade de dano. |
| `reserved` | `u32` | 36 | Zero. |

### WorldBorderState

A borda real de um mundo carregado. 40 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `center_x` | `f64` | 0 | Centro X em blocos. |
| `center_z` | `f64` | 8 | Centro Z em blocos. |
| `diameter` | `f64` | 16 | Diâmetro atual em blocos. |
| `target` | `f64` | 24 | Diâmetro alvo em blocos. |
| `remaining_ticks` | `i64` | 32 | Ticks restantes da transição, ou zero. |

### DamageSource

A origem do dano de um golpe, tal como as operações de `combat` a recebem. 56 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `damage_type` | `u64` | 0 | O handle `registry_entry` do tipo de dano. |
| `attacker` | `u64` | 8 | A entidade à qual o dano é atribuído, `getEntity`, como handle de entidade. 0 se não houver. |
| `direct` | `u64` | 16 | A entidade que causou o dano diretamente, `getDirectEntity`, como uma flecha, expressa como handle de entidade. 0 se não houver. |
| `x` | `f64` | 24 | Coordenada X da origem, `getSourcePosition`, se o bit 512 de `flags` estiver ativo. |
| `y` | `f64` | 32 | Coordenada Y da origem. |
| `z` | `f64` | 40 | Coordenada Z da origem. |
| `flags` | `u32` | 48 | Bits obtidos das tags do tipo de dano: 1 ignora a armadura, 2 ignora os efeitos, 4 ignora a resistência, 8 ignora os encantamentos, 16 ignora a recarga de dano, 32 indica projétil, 64 explosão, 128 ausência de repulsão, 256 ajuste pela dificuldade e 512 presença de uma posição de origem. |
| `reserved` | `u32` | 52 | Zero. |

### DamageIn

A entrada da operação `damage` de `combat`: os dados que o vanilla usa nas reduções por armadura, resistência, proteção e bruxa, com os valores aleatórios já sorteados. 28 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | O dano que chega à armadura após os ajustes do próprio dano e a recarga de dano. |
| `armor` | `f32` | 4 | A armadura da vítima após o desgaste do golpe, seu atributo `armor` arredondado para baixo. Está presente mesmo se o dano ignorar a armadura. |
| `toughness` | `f32` | 8 | Seu atributo `armor_toughness` após o desgaste do golpe. |
| `armor_share` | `f32` | 12 | Se o bit 1 de `flags` estiver ativo, a fração do dano que a armadura absorve após os efeitos de `armor_effectiveness` da arma, já calculada, de 0 a 1. Caso contrário, aplica-se a fórmula de armadura do vanilla. |
| `protection` | `f32` | 16 | O valor calculado de proteção do equipamento encantado contra o dano. É 0 quando o vanilla não o calcula, por exemplo, se a resistência absorveu todo o dano. |
| `resistance` | `i32` | 20 | O amplificador do efeito de resistência, ou -1 se não houver efeito. |
| `flags` | `u32` | 24 | Bits: 1 indica que `armor_share` contém a eficácia da armadura contra a arma, 2 que a vítima é uma bruxa, 4 que ela feriu a si mesma e 8 que o tipo de dano está em `#witch_resistant_to`. |

### CooldownIn

A entrada da operação `invulnerability` de `combat`: um golpe e a recarga de dano da vítima. 12 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | O dano do golpe, após os ajustes do próprio dano. |
| `last_hurt` | `f32` | 4 | O dano do golpe que iniciou a recarga, `lastHurt`. |
| `cooldown` | `i32` | 8 | Os ticks restantes de recarga, `invulnerableTime`. |

### CooldownOut

A resposta da operação `invulnerability` de `combat`. 8 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `outcome` | `u32` | 0 | O valor de `HitCooldown`. |
| `cooldown` | `i32` | 4 | Com `full`, a recarga a iniciar, de 0 a 1200 ticks. No vanilla, é de 20. Nos demais casos, é ignorada. |

### KnockbackIn

A entrada da operação `knockback` de `combat`: os dados que o vanilla usa para calcular o impulso, com a direção aleatória já sorteada. 48 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `strength` | `f64` | 0 | A força do impulso no vanilla antes de aplicar a resistência da vítima: 0,4 para `hurt` e `sweep`, a do ataque para `attack`, 0,5 para `shield`, seis décimos da repulsão da arma para `projectile` e, para `explosion`, a proximidade da vítima ao centro multiplicada pela fração da vítima visível desse ponto e pelo multiplicador de repulsão, como o definido por uma carga de vento. |
| `resistance` | `f64` | 8 | A parcela do impulso a que a vítima resiste: o atributo `knockback_resistance` ou, para `explosion`, o `explosion_knockback_resistance` após o dano da explosão. |
| `x` | `f64` | 16 | Componente X da direção. Para `hurt`, `attack`, `sweep` e `shield`, é o vetor horizontal que aponta para a origem do impulso, tal como `knockback` o recebe no vanilla, sem normalizar. Para `projectile`, é o movimento horizontal da flecha. Para `explosion`, é um vetor unitário para longe do centro, ou zero. |
| `y` | `f64` | 24 | Componente Y da direção: usado para `explosion`; caso contrário, 0. |
| `z` | `f64` | 32 | Componente Z da direção. |
| `kind` | `u32` | 40 | O valor de `KnockbackKind`. |
| `flags` | `u32` | 44 | Bits: 1 indica que o vanilla sorteou a direção usando o gerador aleatório da vítima. Isso ocorre quando `x * x + z * z` da direção recebida é menor que 1.0E-5 e ainda há impulso após aplicar a resistência. |

### BlockPowerCall

Entrada de `redstone_power` de um bloco, após o ID da operação de 4 bytes. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O identificador do mundo. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | O ID de execução do estado do bloco. |
| `face` | `u32` | 24 | Índice de direção do vanilla, de quem lê até o bloco: baixo, cima, norte, sul, oeste e leste. |
| `direct` | `u32` | 28 | 0 para sinal fraco (`getSignal`), 1 para sinal direto (`getDirectSignal`). |

### BlockRuleAnswer

A resposta das operações `neighbor_changed` e `random_tick` de `block_rules`. 8 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | O valor de `BlockRuleAction`. |
| `state` | `u32` | 4 | Com `set`, o ID de estado de bloco em tempo de execução que o bloco assume. Nos demais casos, é ignorado. |

### FluidTickCall

Tick agendado que corresponde ao fluido atual. 40 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Identificador do mundo. |
| `x` | `i32` | 8 | Coordenada X do bloco. |
| `y` | `i32` | 12 | Coordenada Y do bloco. |
| `z` | `i32` | 16 | Coordenada Z do bloco. |
| `state` | `u32` | 20 | ID de estado de bloco em execução. |
| `fluid` | `u32` | 24 | ID no registro de fluidos. |
| `amount` | `i32` | 28 | Quantidade de 1 a 8. |
| `flags` | `u32` | 32 | Bit 0: fonte. Sem fonte, 8 indica queda. |
| `reserved` | `u32` | 36 | Zero. |

### FluidSpreadCall

Destino selecionado em um tick de fluido agendado. 56 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | Identificador do mundo. |
| `x` | `i32` | 8 | Coordenada X da origem. |
| `y` | `i32` | 12 | Coordenada Y da origem. |
| `z` | `i32` | 16 | Coordenada Z da origem. |
| `to_x` | `i32` | 20 | Coordenada X do destino. |
| `to_y` | `i32` | 24 | Coordenada Y do destino. |
| `to_z` | `i32` | 28 | Coordenada Z do destino. |
| `state` | `u32` | 32 | ID do estado de bloco de origem. |
| `to_state` | `u32` | 36 | ID do estado de bloco de destino. |
| `fluid` | `u32` | 40 | ID do fluido proposto. |
| `amount` | `i32` | 44 | Quantidade proposta. |
| `flags` | `u32` | 48 | Bit 0: fonte proposta. |
| `direction` | `u32` | 52 | 0 abaixo, 2 norte, 3 sul, 4 oeste, 5 leste. |

### FluidTickAnswer

Decisão de um tick de fluido agendado. 20 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | 0 vanilla, 1 manter, 2 alterar. Só 2 usa os outros campos. |
| `drop_off` | `i32` | 4 | Quantidade perdida por bloco, de 1 a 8. |
| `slope` | `i32` | 8 | Distância máxima de busca, de 1 a 4. |
| `delay` | `i32` | 12 | Atraso base de 1 a 1200 ticks. O multiplicador de lava ainda vale. |
| `converts` | `u32` | 16 | 0 ou 1: duas fontes vizinhas podem formar uma fonte. |

### Merchant

O mercador cujo menu de troca um jogador tem aberto, como estava quando a chamada foi feita. 24 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | O identificador de entidade do mercador. |
| `xp` | `i32` | 8 | A experiência de troca de um aldeão, 0 para um vendedor ambulante. |
| `level` | `i32` | 12 | O nível de um aldeão, de 1 a 5, 0 para um vendedor ambulante. |
| `flags` | `u32` | 16 | Bits: 1 é um aldeão, não um vendedor ambulante; 2 tem local de trabalho. |
| `reserved` | `u32` | 20 | Zero. |

### FoodStatus

O nível de alimento e a saturação do jogador. 8 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `food` | `i32` | 0 | Nível de alimento de 0 a 20. |
| `saturation` | `f32` | 4 | Saturação de 0 até o nível de alimento. |

### ExperienceStatus

A experiência do jogador no início da chamada. 12 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `level` | `i32` | 0 | Nível atual. |
| `progress` | `f32` | 4 | Fração preenchida da barra até o próximo nível. |
| `total` | `i32` | 8 | O contador `XpTotal` salvo, independente do nível e do progresso. |

### WorldInfo

Um mundo carregado e sua altura de construção. 16 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O identificador do mundo. |
| `min_y` | `i32` | 8 | O menor Y de um bloco. |
| `height` | `i32` | 12 | Sua altura em blocos: o maior Y de um bloco é `min_y + height - 1`. |

### PluginLimits

O que o código de um plugin pode usar neste servidor. 16 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `memory_bytes` | `u64` | 0 | O máximo de memória que ele pode ter, em bytes. Se precisar de mais, é interrompido. |
| `stack_bytes` | `u64` | 8 | Quanto da pilha uma chamada pode usar, em bytes; 0 para um plugin nativo, cujas chamadas usam a do servidor. Uma chamada que vá mais fundo é interrompida. |

### DataFolderStat

O que `data_folder_stat` encontrou. 24 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `size` | `u64` | 0 | O tamanho do arquivo em bytes, 0 para uma pasta. |
| `modified` | `i64` | 8 | Quando foi alterado pela última vez, em milissegundos desde 1970. |
| `kind` | `u32` | 16 | Um `DataFolderKind`. |
| `reserved` | `u32` | 20 | Zero. |

### AsyncWait

No que deu o `async_wait`. 16 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `op` | `u64` | 0 | A operação, para `async_result`, ou 0 se nada chegou. |
| `waited_ms` | `u32` | 8 | Por quanto tempo o servidor foi segurado, em milissegundos, como consta no log de entrada. `server_now_millis` continua sendo o que era. |
| `end` | `u32` | 12 | Um `AsyncWaitEnd`. |

### DataFolderSpace

O que `data_folder_space` encontrou, tudo em bytes. 24 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `total` | `u64` | 0 | O tamanho do disco. |
| `free` | `u64` | 8 | Quanto dele está livre, contando o que o sistema reserva para si. |
| `usable` | `u64` | 16 | Quanto dele o servidor pode ocupar. |
