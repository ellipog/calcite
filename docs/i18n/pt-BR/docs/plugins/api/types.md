---
title: Tipos
description: Todas as enumerações e estruturas de registros da API de plugins, com valores, campos e tamanhos.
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
| `map_decoration_type` | 25 | A aparência das marcas em mapas, as de `live_map_mark`. |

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

### BlockMirror

A direção em que a seleção de blocos será espelhada antes da rotação.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | Não espelha a seleção. |
| `left_right` | 1 | Inverte o eixo Z, trocando norte e sul. |
| `front_back` | 2 | Inverte o eixo X, trocando leste e oeste. |
| `upside_down` | 4 | Inverte o eixo Y, virando cada bloco que pode ficar de cabeça para baixo. |
| `upside_down_left_right` | 5 | Inverte Y e Z, como `upside_down` e `left_right` juntos. |
| `upside_down_front_back` | 6 | Inverte Y e X, como `upside_down` e `front_back` juntos. |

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

### BlockPlaceFlag

Como um bloco personalizado foi colocado ou retirado, no `moved` de `BlockPlaceCall`. Um conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `piston` | 1 | Um pistão o moveu. |
| `skip_side_effects` | 2 | Para `remove`: foi retirado com o `skip_block_entity_sideeffects` de `BlockUpdate`, como fazem `/setblock`, `/fill`, `/clone` e os pistões, então o que sua entidade de bloco contém não é solto. |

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
| `entries` | 5 | Lista por nome o que há em uma pasta, um item por linha: o tamanho em bytes, -1 para uma pasta, a última alteração em milissegundos desde 1970 e o nome, separados por um espaço. Links ficam de fora. Desde 1.22. |

### PackSource

A partir do que `resource_pack_publish` cria o pacote.

| Valor | Número | Significado |
| --- | --- | --- |
| `file` | 0 | Um zip pronto em `plugins/<id>/files/`, servido exatamente como está. |
| `folder` | 1 | Uma pasta em `plugins/<id>/files/`, que o Calcite compacta. Nomes que começam com ponto ficam de fora. |
| `zip` | 2 | Os bytes de um zip pronto, servidos exatamente como estão. |
| `entries` | 3 | Arquivos que o Calcite compacta: um composto NBT sem nome de cada caminho no pacote, como `assets/minecraft/lang/en_us.json`, para seus bytes em um array de bytes. |
| `bundle` | 4 | Um zip pronto na pasta `assets/` do próprio plugin, servido exatamente como está: no arquivo `.calcite` dele ou na pasta de um plugin que o servidor compila. Um servidor anterior à 1.35 responde `bad_argument`. |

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
| `callback` | 11 | Um callback de um bloco, item ou tipo de entidade personalizado, um dos que seu `callbacks` nomeia, chamado no plugin que registrou o tipo. O alvo é o identificador da entrada de registro do tipo. A entrada é o bit do callback, um `BlockCallback`, `ItemCallback` ou `EntityCallback`, como u32 little-endian, seguido do layout que o callback indica. Executa na thread do tick, na região do bloco ou da entidade, com o orçamento do tick: `use`, `before_break`, `break` e `interact` quando o jogador age, o `tick` de uma entidade e depois seu `physics` quando seu turno termina, seu `hurt` depois da cadeia de combate, e os `neighbor`, `place`, `tick` e `random_tick` de um bloco quando termina o passo que os causou, na ordem em que foram causados. Pode ler e alterar os blocos da sua região. A resposta é vazia; ou, para `use`, `fall_on`, `before_break`, `interact`, `finish` e `release`, um byte, 1 se o plugin tratou a ação e a lógica do modelo não executa; ou, para `drops`, `pick`, `stacked_on` e `stacked_on_me`, pilhas; ou, para `hurt`, um byte, 1 para aceitar o golpe; ou, para `physics`, um `Vec3`; ou, para `neighbor`, `tick`, `random_tick` e `place`, um atraso u32 little-endian de 1 a 72000 ticks, que agenda um tick na posição do bloco se o bloco ainda tem esse estado. Qualquer outra resposta é uma falha, e uma chamada que falha não faz mais nada. |
| `dialog` | 12 | A primeira resposta válida do jogador a um diálogo virtual é enviada apenas ao plugin proprietário e processada no orçamento do cliente. O alvo é o handle do objeto virtual. A entrada é um composto NBT com `player` (um Long com o handle do jogador), `button` (um Int com índice a partir de zero) e `fields` (um composto com os campos do diálogo por nome: uma String não confiável para uma caixa de texto, o ID escolhido como String para uma escolha, 0 ou 1 como Byte para uma caixa de seleção e um Float para um controle deslizante). O retorno é um status, não um pacote. |
| `service_undo` | 13 | Uma chamada a um serviço que optou pela notificação foi desfeita. O aviso é entregue após a chamada externa terminar, no escopo da chamada original, com seu handle de serviço e sua entrada. |
| `frame` | 14 | Um quadro bruto de protocolo em uma conexão reivindicada por este plugin com `connection_translate`, ou seu aviso de fechamento ou de login aceito. `target` empacota o estado do protocolo (`target & 0xFF`), `FrameDirection` (`(target >> 8) & 0xFF`: 0 servidor, 1 cliente, 2 fechada, 3 aceita) e o ID do pacote na rede (`target >> 16`, ou 0 em `closed` e `accepted`). A entrada (`packet_read` ou `invocation_input`) é o corpo do pacote sem comprimento nem ID, vazio em `closed`, ou o perfil NBT final em `accepted`. Use `packet_cancel` para descartar, `packet_replace` para manter o mesmo ID com novo corpo, `frame_replace` para trocar ID e corpo, e `frame_emit` para emitir quadros extras em qualquer direção (somente `clientbound` em `accepted`). Em `closed`, a chamada é somente leitura. Se uma chamada `frame` falhar, o Calcite falha em modo fechado e desconecta o cliente. |
| `live` | 15 | Uma chamada da instância live do plugin. O alvo é um `LiveCall` e a entrada, o que essa chamada diz. |

### LiveCall

Para que o servidor chama uma instância live, além das chamadas que todo plugin recebe.

| Valor | Número | Significado |
| --- | --- | --- |
| `start` | 1 | Os mundos estão abertos. É a primeira chamada da instância e vem de novo após uma falha ou um recarregamento, antes de qualquer outra. Depois de uma chamada que entrou em pânico ou ficou sem tempo ou memória, é uma instância nova, pois a memória da antiga é liberada. Depois de uma que retornou um status negativo, é a mesma instância com sua memória, que recomeça: `chunk_load`, `entity_load` e `player_join` vêm de novo para tudo o que existe. O que uma chamada que falhou mudou com as funções `live_*` permanece, e o que pediu às demais, `data_write` inclusive, é descartado. Sem entrada. |
| `stop` | 2 | A última chamada da instância, depois de `save`: o servidor está parando, antes do seu último salvamento, ou o plugin está sendo recarregado. Se a versão nova é recusada depois disso, a antiga continua e a mesma instância recebe `start` de novo. Sem entrada. |
| `level_tick` | 3 | As entidades de bloco de um mundo executaram o tick. Entrada: o identificador do mundo como `u64` little-endian. |
| `tick_end` | 4 | Todos os mundos executaram o tick. Sem entrada. |
| `chunk_load` | 5 | Um chunk com entidades de bloco do plugin está totalmente carregado. Entrada: o identificador do mundo como `u64` little-endian, o X e o Z do chunk como `i32` little-endian e, para cada uma dessas entidades de bloco, seu X, Y e Z como `i32` little-endian e seu estado de bloco como `u32` little-endian. |
| `save` | 6 | O servidor está prestes a salvar tudo, ou `stop` vem a seguir: grave o que mudou. Sem entrada. |
| `chunk_unload` | 7 | Um chunk com entidades de bloco do plugin já não está totalmente carregado: grave o que mudou nele. Entrada como em `chunk_load`. |
| `use_block` | 8 | Um jogador usa um bloco, qualquer bloco com qualquer coisa na mão, antes que o bloco e o que ele segura façam algo. Entrada `BlockUseCall`. Responda o byte 1 se foi tratado, 2 se o bloco deve ser usado mesmo com o jogador agachado e com algo na mão, o que normalmente só usa o que ele segura, ou 0. |
| `item_use_on` | 9 | Um jogador usa um dos itens do plugin em um bloco que não tratou isso. Entrada `BlockUseCall`. Responda o byte 1 se foi tratado, ou 0. |
| `item_use` | 10 | Um jogador usa no ar o que segura. Entrada `EntityInteractCall`, sem entidade. Responda o byte 1 se foi tratado, ou 0. |
| `use_entity` | 11 | Um jogador usa uma entidade, qualquer uma com qualquer coisa na mão, antes que a entidade faça algo. Entrada `EntityInteractCall`. Responda o byte 1 se foi tratado, ou 0. |
| `attack_block` | 12 | Um jogador começa a quebrar um bloco. Entrada `BlockUseCall`. Responda o byte 1 se foi tratado e o bloco fica, ou 0. |
| `attack_entity` | 13 | Um jogador ataca uma entidade. Entrada `EntityInteractCall`. Responda o byte 1 se foi tratado e a entidade não sofre dano, ou 0. |
| `menu_click` | 14 | Um jogador clicou em um menu que `live_menu_open` abriu. Entrada `LiveMenuCall`. O plugin move as pilhas e envia o menu de novo. |
| `menu_button` | 15 | Um jogador apertou um botão de um menu que `live_menu_open` abriu. Entrada `LiveMenuCall`. |
| `menu_close` | 16 | Um jogador fechou um menu que `live_menu_open` abriu, saiu, morreu ou teve outro aberto no lugar. Entrada `LiveMenuCall`. Vem depois que termina a chamada que fez isso. |
| `entity_load` | 17 | Uma entidade de um dos tipos do plugin chegou a um mundo, nova ou com seu chunk, ou já estava lá quando a instância começou; ou seus dados foram gravados enquanto estava lá, por `/data` ou qualquer coisa que não as chamadas live do próprio plugin, então leia de novo o que está guardado nela. Entrada `LiveEntityCall`, seguida de um `u32` little-endian: 1 se já estava lá e seus dados foram gravados, senão 0. Para uma que uma chamada live criou, vem depois dessa chamada. |
| `entity_unload` | 18 | Uma entidade de um dos tipos do plugin deixou um mundo: seu chunk foi salvo, ela foi para outro mundo ou deixou de existir de vez. Entrada `LiveEntityCall`, seguida de 1 como `u32` little-endian se deixou de existir de vez, senão 0. Já é tarde para guardar algo nela: guarde com `live_entity_keep` o que deve durar assim que mudar. |
| `living_drops` | 19 | Uma criatura morreu, antes de aparecer o que ela solta; se uma chamada live a matou, depois dessa chamada. Não se pergunta por jogadores nem por suportes de armaduras. Entrada `LiveEntityCall`, o ID do tipo de dano precedido do seu tamanho como `u32` little-endian e, do mesmo modo, cada pilha. Não responda nada para deixar os itens soltos como estão, ou o byte 1 e, do mesmo modo, cada pilha que ela solta no lugar deles. |
| `reload` | 20 | Os pacotes de dados foram lidos de novo: tags, receitas e o resto podem ter mudado. Sem entrada. |
| `player_join` | 21 | Um jogador entrou e está no mundo, ou já estava lá quando a instância começou. Entrada: seu identificador como `u64` little-endian. |
| `player_leave` | 22 | Um jogador está prestes a sair, antes de ser salvo: ainda pode ser lido e alterado. Entrada: seu identificador como `u64` little-endian. |
| `payload` | 23 | O cliente de um jogador enviou um payload personalizado em um canal cujo namespace é o ID do plugin, registrado ou não. Entrada: o identificador do jogador como `u64` little-endian, o canal precedido do seu tamanho como `u32` little-endian e os dados do payload. |
| `block_entity_data` | 24 | O servidor pôs NBT em uma das entidades de bloco do plugin: `/data`, `/setblock`, `/fill` e `/clone`, uma estrutura ou o item com que foi colocada; ou ela chegou ao mundo sem o `place` do seu bloco, que o `strict` de `/setblock`, `/fill`, `/clone` e `/place template` omite, com ou sem NBT. Vem depois do `place` do bloco, se houver, quando termina o passo que o fez. O que uma estrutura pôs ali tem `calcite:placed`, um byte 1, também em um chunk que é gerado, até que `live_block_entity_write` ponha outra coisa. O que o próprio plugin põe com `live_block_entity_write` não é avisado; o que outro plugin põe é, desde a 1.173. Entrada: o identificador do mundo como `u64` little-endian, X, Y e Z como `i32` little-endian e o estado do bloco como `u32` little-endian, seguidos do que ela contém agora, como `live_block_entity_read` o dá. |
| `container_read` | 25 | Um funil, carrinho com funil, liberador ou fabricador quer colocar uma pilha em um dos blocos do plugin cuja definição tem `container`, ou retirar uma, ou a instância de outro plugin acessa o bloco com `live_container` e semelhantes, o que exige `container_shared`. Entrada: o identificador do mundo como `u64` little-endian, X, Y e Z como `i32` little-endian, o estado do bloco como `u32` little-endian e o lado pelo qual é acessado como `u32` little-endian. Não responda nada se agora não há contêiner; do contrário o byte 1 e, para cada slot que esse lado alcança, em ordem, seu número e o tamanho da sua pilha como `u32` little-endian e a pilha. Se ela não indica um lado, o lado é 6, que abrange todos os slots. |
| `container_may` | 26 | Se uma pilha pode entrar em um slot que `container_read` deu, `canPlaceItem` e `canPlaceItemThroughFace`, ou ser retirada dele, `canTakeItem` e `canTakeItemThroughFace`. Entrada como em `container_read`, seguida do slot e de 1 para retirar ou 0 para colocar, como `u32` little-endian, e da pilha: a que é colocada, ou toda a do slot. Responda o byte 1 se pode, ou 0. A um plugin que responde `container_fits`, isto só é perguntado para uma pilha a retirar. |
| `container_set` | 27 | Um slot que `container_read` deu tem agora outra pilha. Entrada como em `container_read`, seguida do slot como `u32` little-endian e da pilha. |
| `chunk_watch` | 28 | O cliente de um jogador está prestes a receber um chunk com entidades de bloco do plugin: grave com `live_block_entity_write` o que mudou nelas desde então, e é isso que o cliente recebe. Entrada: o identificador do jogador como `u64` little-endian, e depois como em `chunk_load`. |
| `block_fit` | 29 | `/setblock` ou `/fill` está prestes a colocar um bloco do plugin cuja definição tem o callback `shape`, ou uma estrutura acabou de fazê-lo, `updateFromNeighbourShapes`. Entrada: o identificador do mundo como `u64` little-endian, X, Y e Z como `i32` little-endian e o estado do bloco como `u32` little-endian. Responda com o estado que ele tem entre os blocos ao redor como `u32` little-endian, ou nada para deixá-lo como está. As propriedades que o comando nomeia mantêm seus valores. |
| `projectile_hit` | 30 | Um projétil atingiu um bloco, qualquer bloco, quando um dos blocos do plugin tem o callback `projectile`. Vem quando termina o passo que o fez: um item arremessado já não existe a essa altura, e o que resultou dele já aconteceu, embora nada resulte se a definição do bloco o absorve com `absorbs`. Entrada: os identificadores do mundo, do projétil e do seu dono como `u64` little-endian, o último 0 se não é um jogador que está aqui, o X, Y e Z do bloco como `i32` little-endian, seu estado e o lado como `u32` little-endian, onde atingiu como três `f64` little-endian, o tipo do projétil precedido do seu tamanho como `u32` little-endian e, por fim, a pilha que é um item arremessado ou uma flecha, se houver. |
| `block_entity_read` | 31 | O servidor está prestes a ler uma das entidades de bloco do plugin: `/data`, `/clone`, `/loot`, `/execute if`, um jogador que salva um bloco de estrutura, que seleciona o bloco com seus dados ou os copia com F3+I. Grave com `live_block_entity_write` o que mudou nela. Desde a 1.173, também antes do `live_block_entity_read` de outro plugin, que pode vir no meio de um tick. Um bloco de estrutura que a redstone faz salvar encontra o que foi gravado por último. Entrada como em `block_fit`. Sem resposta. |
| `block_mined` | 32 | Um jogador quebrou um bloco, logo depois de `mineBlock` desgastar o que ele segura e antes de o bloco soltar algo. Entrada: os identificadores do jogador e do mundo como `u64` little-endian, X, Y e Z como `i32` little-endian, o estado que o bloco tinha como `u32` little-endian, 1 como `u32` little-endian se `mineBlock` foi chamado ou 0 no criativo, e depois a pilha que ele tem agora na mão principal. Sem resposta. |
| `entity_hit` | 33 | O ataque de um jogador, ou a estocada de uma lança, atingiu uma entidade viva, logo antes do `hurtEnemy` da arma: o dano está feito, a arma ainda não se desgastou. A mão é a da arma. Um suporte de armaduras não pode ser lido nem alterado durante a chamada. Entrada `EntityInteractCall`. Sem resposta. |
| `entity_seen` | 40 | Um jogador começa a ver uma entidade para a qual `live_entity_spawn_data` pediu isto. Entrada `LiveEntityCall`, seguida do identificador do jogador como `u64` little-endian. Responda com o payload que ele recebe com ela, ou nada para quem não recebe mais do que os pacotes de qualquer entidade. |
| `entity_dismount` | 41 | Um passageiro deixou uma entidade de um dos tipos do plugin: por conta própria, pelo plugin ou porque um dos dois foi removido. Entrada `LiveEntityCall` do veículo, o identificador do passageiro como `u64` little-endian e o lugar onde o servidor o põe como `Vec3`. Não responda nada, ou um `Vec3` para pô-lo ali, também no caso de um jogador. A resposta não é usada se a essa altura o veículo ou o passageiro já não existe. A que foi causada por uma chamada live do próprio plugin pode ser obtida com `live_event` antes de essa chamada terminar; se não, é chamada depois dela. |
| `entity_save` | 42 | Uma entidade de um dos tipos do plugin está prestes a ser salva, com seu chunk, com o mundo, com o jogador que está montado nela ou em uma estrutura, ou a ser levada a outra dimensão; ou seus dados estão prestes a ser lidos, por `/data`, por `nbt=` em um seletor e similares, o que pergunta no máximo uma vez por tick. Uma chamada live não pode ser feita dentro de outra, então o que uma chamada live lê ou executa é o que foi guardado por último. Entrada `LiveEntityCall`. Responda com o que fica guardado nela a partir de agora, como `live_entity_keep` o recebe, ou nada para deixar como está. |
| `entity_tick` | 43 | Uma entidade de um tipo que `live_entity_watch` pediu está prestes a executar seu tick, montada ou não. Entrada `LiveEntityCall`. Sem resposta. |
| `item_come` | 44 | Uma entidade de item com um dos itens do plugin chegou a um mundo, nova ou com seu chunk, onde `live_entity_watch` pediu isto, e nenhum cliente a tem ainda: o plugin pode retirá-la com `live_entity_remove` e pôr ali uma entidade própria. Entrada `LiveEntityCall`. Sem resposta. |
| `craft` | 45 | O que uma grade de fabricação produz com uma receita de um dos `recipe_serializer` do plugin cuja definição tem `crafting`, `matches` e `assemble` de `CustomRecipe`: em uma bancada de trabalho, na grade do próprio jogador ou em um fabricador, antes das receitas que vêm depois dela na ordem do gerenciador de receitas. Entrada: a largura e a altura da grade como `u32` little-endian, recortada ao que há nela como em `CraftingInput`, o ID da receita precedido do seu tamanho como `u32` little-endian e, do mesmo modo, a pilha de cada slot, linha por linha, com quantidade 1. Responda com a pilha que ela produz, ou nada se não corresponde. A resposta é guardada para a mesma grade até as receitas serem lidas de novo ou a instância recomeçar, então não pode depender de mais nada. |
| `map_mark_check` | 46 | Um mapa que alguém leva na mão foi redesenhado onde está uma das marcas do plugin, `checkBanners`: o plugin pode mudá-la com `live_map_mark` ou tirá-la com `live_map_unmark` se o que ela representava já não está ali. Vem pela coluna de blocos em que a marca foi posta, logo depois de ela ser desenhada, para um mapa que não está bloqueado e em uma dimensão sem teto. Entrada: o identificador do mundo como `u64` little-endian, o ID do mapa como `i32` little-endian, a chave da marca precedida do seu tamanho como `u32` little-endian e seus dados. Sem resposta. |
| `container_fits` | 60 | `container_may` para uma pilha a colocar, perguntado uma só vez para todos os slots: em quais dos que `container_read` dá a pilha pode entrar, segundo `canPlaceItem` e `canPlaceItemThroughFace`. Entrada como em `container_read`, seguida da pilha. Responda o byte 1 e depois os números desses slots como `u32` little-endian em qualquer ordem, nenhum se não entra em nenhum. Deixe de fora um slot sem espaço para ela agora, no qual nada entraria mesmo: um funil pergunta isto primeiro e só lê o contêiner se há um slot. Se o bloco não é um contêiner por esse lado, responda só o byte 1. A um plugin que não responde nada, ou 0, passa-se a perguntar `container_may` para cada slot, até sua instância recomeçar, então responda para todos os contêineres do plugin ou para nenhum. |
| `storage_read` | 61 | A instância de outro plugin lê com `live_storage_read` o armazenamento de recursos de um bloco do plugin cuja definição tem `storage`. Entrada: o identificador do mundo como `u64` little-endian, X, Y e Z como `i32` little-endian, o estado do bloco como `u32` little-endian, o lado como `u32` little-endian (6 quando nenhum é indicado) e o tipo de recurso como `u32` little-endian (`StorageKind`). Não responda nada se o bloco não tiver armazenamento desse tipo nesse lado; se tiver, responda o byte 1 e depois cada visão precedida do seu tamanho como `u32` little-endian: o tamanho da variante como `u32` little-endian, a variante, e a quantidade e a capacidade como `i64` little-endian. Uma variante fica vazia quando não há recurso, e sempre para energia; nos outros casos é o ID em tempo de execução do recurso como `u32` little-endian seguido, se houver componentes, de um composto NBT binário sem nome. |
| `storage_move` | 62 | A instância de outro plugin coloca ou retira um recurso com `live_storage_move` em um bloco do plugin cuja definição tem `storage`. Entrada como em `storage_read`, depois a quantidade máxima a mover como `i64` little-endian, 1 para retirar ou 0 para colocar como `u32` little-endian, 1 para apenas simular ou 0 para mover como `u32` little-endian, e a variante. Só o mesmo recurso com os mesmos componentes é movido. Responda a quantidade movida, ou que seria movida, como `i64` little-endian. Não altere nada ao simular. Verifique primeiro e escreva por último: quem chama recebe `service_failed` quando esta chamada falha, mesmo que o recurso já tenha sido movido. Compare os componentes como NBT, não byte a byte, porque as chaves podem vir em qualquer ordem. Sem componentes não há composto, e um composto vazio é inválido. Responda 0 quando nada é movido: não responder a um movimento real conta como falha. |
| `storage_slot_move` | 63 | A instância de outro plugin coloca ou retira um recurso com `live_storage_slot_move` em um único slot ou tanque de um bloco do plugin cuja definição tem `storage`. Entrada como em `storage_move`, com o slot como `u32` little-endian antes da variante. Os slots são contados a partir de 0 na ordem em que o plugin lista suas visualizações em `storage_read` para o mesmo lado, então liste também os vazios: um slot precisa manter seu número. Responda só o byte 0, sem mover nada, quando o armazenamento não pode ser acessado por slot; caso contrário, responda o byte 1 e a quantidade movida, ou que seria movida, como `i64` little-endian: 0 para um slot que ele não tem. O resto é como em `storage_move`. |
| `item_storage_read` | 64 | A instância de outro plugin lê com `live_item_storage_read` o que contém um item do plugin cuja definição tem `storage`. Entrada: o tipo como `u32` little-endian (`StorageKind`) e depois uma pilha de um, como nas chamadas live. Responda como em `storage_read`: nada quando o item não contém nada desse tipo; caso contrário, o byte 1 e suas visualizações. |
| `item_storage_move` | 65 | A instância de outro plugin pergunta com `live_item_storage_move` em que se transforma um item do plugin cuja definição tem `storage` quando um recurso é colocado ou retirado. Entrada: o tipo como `u32` little-endian (`StorageKind`), a quantidade máxima como `i64` little-endian, 1 para retirar ou 0 para colocar como `u32` little-endian, a pilha de um precedida do seu tamanho como `u32` little-endian e a variante como em `storage_move`. Não responda nada quando o item não contém nada desse tipo; caso contrário, responda o byte 1, a quantidade movida como `i64` little-endian e a pilha como ela fica, de um ou vazia. Não altere mais nada: quem chama pode descartar a resposta, e então nada aconteceu. |

### LiveWatch

O que `live_entity_watch` pede, bits a combinar.

| Valor | Número | Significado |
| --- | --- | --- |
| `come` | 1 | `entity_load` e `entity_unload` para elas, como para as do próprio plugin. |
| `tick` | 2 | `entity_tick` antes de cada um dos seus ticks. |
| `items` | 4 | Para `minecraft:item`, e sozinho: `item_come` para cada uma com um dos itens do plugin. |

### StorageKind

O que um armazenamento contém, para `live_storage_read` e `live_storage_move`, e para as chamadas `storage_read` e `storage_move` do dono.

| Valor | Número | Significado |
| --- | --- | --- |
| `item` | 1 | Itens: uma variante é o ID em tempo de execução do item com componentes opcionais, e as quantidades são unidades. |
| `fluid` | 2 | Fluidos: uma variante é o ID em tempo de execução do fluido com componentes opcionais, e as quantidades são droplets, 81000 por balde. |
| `energy` | 3 | Energia: as variantes são vazias, e as quantidades e capacidades são unidades de energia. |

### LiveUpdate

O que `live_block_update` avisa.

| Valor | Número | Significado |
| --- | --- | --- |
| `neighbors` | 0 | `updateNeighborsAt`: os seis blocos ao redor. |
| `neighbors_except` | 1 | `updateNeighborsAtExceptFromFacing`: os blocos ao redor, menos o de `side`. |
| `comparators` | 2 | `updateNeighbourForOutputSignal`: os comparadores que o leem. |
| `one` | 3 | `neighborChanged` para o próprio bloco. |
| `clients` | 4 | `sendBlockUpdated`: o bloco e sua entidade de bloco são enviados de novo. |
| `shapes` | 5 | `updateNeighbourShapes`: os blocos ao redor se ajustam ao estado `source` dali. |
| `indirect` | 6 | `updateIndirectNeighbourShapes`: os blocos mais distantes que o estado `source` alcança ali, como faz o pó de redstone. |

### LiveSignal

Que sinal de redstone `live_signal` lê.

| Valor | Número | Significado |
| --- | --- | --- |
| `best` | 0 | `getBestNeighborSignal`: o sinal mais forte que os blocos ao redor lhe dão. |
| `from` | 1 | `getSignal`: o que o bloco da posição dá a um bloco do seu outro lado a partir de `side`. |
| `direct_from` | 2 | `getDirectSignal`, como `from`. |
| `direct_to` | 3 | `getDirectSignalTo`: o sinal direto mais forte que os blocos ao redor lhe dão. |
| `analog` | 4 | `getAnalogOutputSignal`: o que um comparador em `side` lê dele. |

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
| `neighbor` | 1 | `neighborChanged`: um bloco ao lado mudou. Depois da lógica do modelo, enquanto o bloco ainda tem esse estado. Entrada `BlockNeighborCall` e, para uma instância live, em seguida o `BlockPos` da mudança. |
| `tick` | 2 | `tick`: um tick agendado nessa posição foi executado. Executa depois da lógica do modelo. A entrada é `BlockTickCall`. |
| `random_tick` | 4 | `randomTick`: o bloco recebeu um tick aleatório. Seus estados recebem ticks aleatórios. Executa depois da lógica do modelo. A entrada é `BlockTickCall`. |
| `use` | 8 | `useWithoutItem` e `useItemOn`: um jogador usou o bloco. Executa antes da lógica do modelo. A entrada é `BlockUseCall`. |
| `break` | 16 | `playerDestroy`: um jogador quebrou o bloco. Executa depois da lógica do modelo. A entrada é `BlockBreakCall`. |
| `place` | 32 | `onPlace`: o bloco foi colocado. Executa depois da lógica do modelo. A entrada é `BlockPlaceCall`. |
| `remove` | 64 | Foi substituído por um bloco que não é ele. Entrada `BlockPlaceCall`, em que `state` é o estado que tinha e `old` o que está ali agora. Quando `moved` tem `skip_side_effects`, ele não solta nada do que contém. |
| `shape` | 128 | `updateShape`: um bloco ao lado mudou de forma. Depois da lógica do modelo. Entrada `BlockNeighborCall`, em que `source` é o bloco dali e `orientation` o lado em que está: 0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste. |
| `inside` | 256 | `entityInside`: a caixa de uma entidade entrou no espaço do bloco durante seus movimentos em um tick, qualquer que seja a forma do bloco. Uma vez por bloco e tick, depois que as entidades do mundo executaram o tick, e a de um jogador depois do seu próprio tick. Entrada `BlockEntityCall`. |
| `land` | 512 | Uma entidade se moveu e este é o bloco em que ela está, `getOnPosLegacy`, tenha caído ou não: a cada movimento próprio enquanto está ali. Depois dos mesmos ticks que `inside`. Entrada `BlockEntityCall`. |
| `step_on` | 1024 | `stepOn`: uma entidade está no chão sobre ele quando os blocos agem sobre a entidade, a cada tick. Depois dos mesmos ticks que `inside`. Entrada `BlockEntityCall`. |
| `fall_on` | 2048 | `fallOn`: uma entidade caiu sobre o bloco. Entrada `BlockEntityCall`, em que `amount` é a altura da queda. A pergunta vem antes de a queda causar dano, para tudo que não é jogador depois dos mesmos ticks que `inside`, e uma resposta 1 impede o dano, no caso de um carrinho o de quem está nele. Do contrário, o `fall_damage` do bloco, ou aquilo como que ele conta em `counts_as`, diz o que resta da queda. Uma resposta não muda nada para um bloco em queda nem para um carrinho com dinamite que explode. |
| `projectile` | 4096 | `onProjectileHit`: um projétil o atingiu. Entrada `BlockEntityCall`, em que `side` e `at` dizem onde e `by` é o jogador que o disparou. A esta altura o projétil pode já não existir. |
| `minecart` | 8192 | Um carrinho passou por ele, sendo um trilho: a cada tick, e no primeiro trilho de um tick com `minecart_improvements`. Depois dos mesmos ticks que `inside`. Entrada `BlockEntityCall`. |
| `neighbor_changed_entity` | 16384 | O que um comparador lê do bloco ao lado, a norte, sul, oeste ou leste, mudou, como fazem as pilhas de um contêiner. Entrada `BlockNeighborCall`, em que `source` é o bloco dali, e depois, para uma instância live, seu `BlockPos`. |
| `before_break` | 32768 | `playerWillDestroy`: um jogador está quebrando o bloco, e ele e sua entidade de bloco ainda estão ali. Entrada `BlockBreakCall`. Uma resposta 1 deixa o bloco como o plugin o deixou, sem soltar nada, como quando `removeBlock` não muda nada. |
| `drops` | 65536 | `getDrops`: o bloco está prestes a soltar o que solta, no lugar da tabela de saque, com `block_drops` ativado. Entrada `BlockEntityCall`, em que `entity` é quem o quebrou ou 0 e `amount` é o raio da explosão que o quebrou ou 0, seguida da ferramenta, uma pilha como as funções live a recebem, ou nada. Quando um jogador o quebra, ele e sua entidade de bloco ainda estão ali. Nos demais casos, a pergunta vem quando o passo termina, antes do `remove` do próprio bloco. Responda com cada pilha a soltar, precedida do seu tamanho como `u32` little-endian. Uma chamada que falha solta o que a tabela de saque diz. Obtido com `live_event`, não é respondido: o próprio plugin solta as pilhas. |
| `pick` | 131072 | `getCloneItemStack`: um jogador o seleciona. Entrada `BlockEntityCall`, em que `entity` é o jogador e `amount` é 1 se os dados do bloco também vão para a pilha, senão 0. Responda com a pilha precedida do seu tamanho como `u32` little-endian, ou nada para nenhuma. Uma chamada que falha seleciona o item `picked` do estado ou, sem ele, o do próprio bloco. |
| `open` | 262144 | `DoorBlock.setOpen`: uma criatura ou uma carga de vento o abre ou fecha, para um bloco cuja definição tem `door`. Entrada `BlockEntityCall`, em que `entity` é a criatura ou 0 e `amount` é 1 para abrir e 0 para fechar. O plugin o altera, toca seu som e gera seu evento de jogo. Sem este callback, só o `open` é alterado. |

### EntityCallback

Os callbacks de um tipo de entidade personalizado, um bit por callback, conforme os nomes em `callbacks` na definição.

| Valor | Número | Significado |
| --- | --- | --- |
| `tick` | 1 | Seu tick, depois do tick do modelo. A entrada é `EntityTickCall`. |
| `physics` | 2 | Seu movimento e sua física. A entrada é `EntityPhysicsCall`. Roda depois de `tick`; retorna um `Vec3` para mover a entidade com colisões, ou nada para deixá-la no lugar. |
| `collide` | 4 | Sua colisão com outras entidades, inclusive as que estão montadas nela. Entrada `EntityCollideCall`. Só informa sobreposições, sem empurrões. |
| `interact` | 8 | A interação de um jogador com a entidade, antes da lógica do modelo. A entrada é `EntityInteractCall`. |
| `hurt` | 16 | O dano que recebe. A entrada é `EntityHurtCall`. Roda após a cadeia de combate; 1 aceita o golpe e 0 ou nenhuma resposta o ignora. |

### ItemCallback

Os callbacks de um item personalizado, um bit cada, como o `callbacks` da definição os nomeia. Cada um é chamado quando um jogador age, e `dispense` quando o tick de um ejetor termina, com o orçamento do tick.

| Valor | Número | Significado |
| --- | --- | --- |
| `use_tick` | 1 | `onUseTick`: um jogador continuou a usá-lo por um tick, antes de esse tick ser descontado do que resta. As partículas e o som de um consumível vêm antes, e uma pilha com `minecraft:kinetic_weapon` não o recebe. Entrada `ItemUseCall`. |
| `finish` | 2 | `finishUsingItem`: o uso durou todos os seus ticks. Entrada `ItemUseCall`. Responda 1 se o plugin fez o que o item faz, e o que a mão tem depois da chamada fica nela; do contrário ele é gasto como diz seu `minecraft:consumable`. Sua recarga e seu `minecraft:use_remainder` vêm depois nos dois casos. |
| `release` | 4 | `releaseUsing`: o jogador o soltou antes de o uso terminar, ainda com o mesmo item na mão. Entrada `ItemUseCall`. Responda 1 se ele fez algo, e então vêm sua recarga e seu `minecraft:use_remainder`. |
| `stacked_on` | 8 | `overrideStackedOnOther`: um jogador clicou em um slot com ele no cursor. Entrada `ItemClickCall`. Não responda nada para o efeito normal do clique, ou responda o que o slot e depois o cursor passam a ter, cada um uma pilha precedida do seu tamanho como `u32` little-endian. Uma mudança que o slot não permite não é feita, e o clique não faz nada. |
| `stacked_on_me` | 16 | `overrideOtherStackedOnMe`: um jogador clicou em um slot em que ele está, com outra pilha ou nada no cursor, e essa pilha não ficou com o clique. Entrada e resposta como em `stacked_on`. |
| `dispense` | 32 | `DispenseBehavior.execute`: um ejetor o escolheu para soltar. Entrada `ItemDispenseCall`. Responda 1 se uma unidade da pilha foi gasta, com o som e a fumaça de um ejetor; do contrário acontece o que diz seu `minecraft:dispense_behavior`. |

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

### TeleportRelative

Quais partes do teletransporte são relativas no início do evento. Um conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `x` | 1 | Mover em relação à coordenada X atual do jogador. |
| `y` | 2 | Mover em relação à coordenada Y atual do jogador. |
| `z` | 4 | Mover em relação à coordenada Z atual do jogador. |
| `yaw` | 8 | Girar em relação à orientação horizontal atual do jogador. |
| `pitch` | 16 | Girar em relação à inclinação vertical atual do jogador. |
| `velocity_x` | 32 | Manter a velocidade no eixo X. |
| `velocity_y` | 64 | Manter a velocidade no eixo Y. |
| `velocity_z` | 128 | Manter a velocidade no eixo Z. |
| `rotate_velocity` | 256 | Antes de manter os componentes da velocidade, girar o vetor de acordo com a mudança dos ângulos horizontal e vertical. |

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

### LootAction

O que o plugin que reservou o recipiente solicita quando um jogador o abre.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | Negar a abertura ou retirar uma solicitação anterior. |
| `resume` | 1 | Retomar uma visualização salva sem sortear os itens de novo. |
| `roll` | 2 | Sortear os itens da tabela de saque para este jogador. |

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
| `natural` | 0 | Geração natural, incluindo patrulhas, phantoms, cercos, gatos e vendedores ambulantes. |
| `spawner` | 1 | Um gerador ou gerador de desafio. |
| `spawn_egg` | 2 | Um ovo gerador. |
| `breeding` | 3 | Reprodução, eclosão, ou um shulker ou allay que cria outro. |
| `command` | 4 | Um comando. |
| `plugin` | 5 | Um plugin. |
| `chunk_generation` | 6 | Geração de chunks, incluindo as estruturas neles. |
| `structure` | 7 | Uma estrutura colocada no mundo, por exemplo com `/place`. |
| `conversion` | 8 | A conversão de outra entidade, como ao curar um aldeão zumbi. |
| `other` | 9 | Qualquer outro caso, como um item solto, um projétil, um bloco que cai, um golem construído ou uma invasão. |

### OrbSource

A recompensa que criou um orbe de experiência. Versões futuras podem acrescentar outras.

| Valor | Número | Significado |
| --- | --- | --- |
| `bottle` | 0 | Um frasco de experiência se quebrou. |
| `trade` | 1 | Um comerciante recompensou uma troca. |
| `breeding` | 2 | Animais se reproduziram. |
| `fishing` | 3 | Um jogador recolheu uma captura na pesca. |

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
| `complete` | 9 | Gera um chunk independente a partir de ar, com biomas e elementos do terreno. O Calcite calcula os mapas de altura. As ferramentas pulam a geração inicial de mobs do vanilla e comparam as entidades fornecidas pelo gerador. Somente nas ferramentas do gerador. |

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

### WorldFlag

O que vale em um mundo, como os bits de `WorldState.flags`. Um conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `raining` | 1 | Chove, como em `weather_change`. Os jogadores veem a chuva aumentar por cerca de cinco segundos. |
| `thundering` | 2 | O trovão está ativado, como em `weather_change`. Só aparece enquanto também chove. |
| `has_weather` | 4 | O mundo pode ter clima. Sem este bit, não chove nem troveja. |
| `has_clock` | 8 | O mundo tem um relógio que marca sua hora. |
| `fixed_time` | 16 | O tipo do mundo mantém o céu em uma única hora, como os do Nether e do End. O relógio do End continua andando. |
| `time_running` | 32 | O relógio anda: não está pausado, e a regra do jogo `advance_time` está ativada. `/tick freeze` não conta, embora o relógio fique parado nesse caso. |
| `hardcore` | 64 | O mundo do servidor é hardcore. |
| `pvp` | 128 | Os jogadores podem ferir uns aos outros. |
| `spawning` | 256 | Os mobs surgem por conta própria. |

### WorldStateField

Do que trata um evento `world_state_change` e, portanto, o que seus `before` e `after` contêm. Versões futuras podem acrescentar outros.

| Valor | Número | Significado |
| --- | --- | --- |
| `time` | 0 | `WorldState.time`, movido de outra forma que não a passagem do tempo. |
| `weather` | 1 | Os bits `raining` e `thundering` de `WorldFlag`: 0 limpo, 1 chuva, 3 tempestade, 2 trovão sem chuva, que os jogadores veem como tempo limpo. |
| `difficulty` | 2 | `WorldState.difficulty`. |
| `pvp` | 3 | Se os jogadores podem ferir uns aos outros, 0 ou 1. |
| `spawning` | 4 | Se os mobs surgem por conta própria, 0 ou 1. |
| `time_running` | 5 | Se o relógio anda, 0 ou 1, o que `/tick freeze` não muda. |

### StateCause

O que mudou o estado de um mundo ou uma regra do jogo. Versões futuras podem acrescentar outros.

| Valor | Número | Significado |
| --- | --- | --- |
| `command` | 0 | Um comando, não importa quem o executou. |
| `sleep` | 1 | Os jogadores dormiram a noite toda. |
| `cycle` | 2 | O próprio ciclo do clima. |
| `plugin` | 3 | Uma chamada `world_set_*` de um plugin. |
| `client` | 4 | Um operador, pelos menus do seu jogo. |
| `management` | 5 | O servidor de gerenciamento. |
| `test` | 6 | O ambiente de um teste do jogo. |

### BlockFlag

O que vale para um estado de bloco, como os bits de `BlockInfo.flags`. Teste os bits de que precisa, pois versões futuras podem definir outros. Um conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `air` | 1 | Ar, ar de caverna ou ar do vazio. |
| `solid` | 2 | Sólido pelas regras do próprio jogo, principalmente pelo tamanho da forma de colisão: uma laje é e um tapete não. |
| `replaceable` | 4 | Um bloco colocado ali toma o lugar dele, como com a grama baixa e a água. |
| `liquid` | 8 | Água, lava ou uma coluna de bolhas. Um bloco alagado não é, embora tenha um `fluid`. |
| `fluid_source` | 16 | O fluido dentro dele é uma fonte. |
| `full_cube` | 32 | As seis faces de colisão coincidem com as de um cubo de um bloco. |
| `opaque` | 64 | Um cubo inteiro que esconde o que está atrás, como a pedra e ao contrário do vidro. |
| `conductor` | 128 | A energia de redstone passa por ele. |
| `needs_tool` | 256 | Não derruba nada se não for quebrado com a ferramenta certa. |
| `lava_burns` | 512 | A lava por perto pode pôr fogo nele. |
| `random_ticks` | 1024 | Recebe ticks aleatórios, como as plantações. |
| `collides` | 2048 | Algo pode esbarrar nele: a forma de colisão não está vazia. |
| `falls` | 4096 | Cai quando nada o sustenta, como areia, uma bigorna, andaimes e espeleotemas pontiagudos pendurados. |
| `held_by_block_entity` | 8192 | Só sua entidade de bloco impede que um pistão o mova, então `BlockInfo.push` é `blocked` embora o bloco em si se movesse, como o de um baú. O que move blocos com seus dados pode levá-lo; obsidiana ou um bloco que se diz `immoveable`, não. |

### PushReaction

O que um pistão faz com um bloco, para `BlockInfo.push`.

| Valor | Número | Significado |
| --- | --- | --- |
| `moves` | 0 | Empurra e puxa. |
| `pushes` | 1 | Empurra e nunca puxa, como com a terracota vitrificada. |
| `breaks` | 2 | Quebra o bloco. |
| `blocked` | 3 | Não consegue movê-lo, como com a obsidiana, a rocha-mãe, um pistão estendido e a maioria dos blocos com entidade de bloco. |

### BlockShapeKind

Qual das formas de um bloco `block_shape` retorna.

| Valor | Número | Significado |
| --- | --- | --- |
| `collision` | 0 | Aquilo em que as entidades esbarram. Água e lava não têm. |
| `outline` | 1 | Aquilo para o que um jogador aponta, desenhado em volta do bloco que ele olha. |

### SoundSource

Que ajuste de volume um som segue.

| Valor | Número | Significado |
| --- | --- | --- |
| `master` | 0 | Principal. |
| `music` | 1 | Música. |
| `records` | 2 | Jukeboxes e blocos musicais. |
| `weather` | 3 | Clima. |
| `blocks` | 4 | Blocos. |
| `hostile` | 5 | Criaturas hostis. |
| `neutral` | 6 | Criaturas amistosas. |
| `players` | 7 | Jogadores. |
| `ambient` | 8 | Ambiente. |
| `voice` | 9 | Voz. |
| `ui` | 10 | A interface. |

### LiveClip

Que forma de um bloco uma linha encontra, `ClipContext.Block`.

| Valor | Número | Significado |
| --- | --- | --- |
| `collider` | 0 | Sua forma de colisão. |
| `outline` | 1 | Seu contorno. |
| `visual` | 2 | Sua forma visual. |
| `fall_damage` | 3 | Sua forma de colisão, ou o bloco inteiro se ele zera as quedas. |

### LiveClipFluid

Que fluidos uma linha encontra, `ClipContext.Fluid`.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | Nenhum. |
| `source` | 1 | Fontes. |
| `any` | 2 | Todos. |
| `water` | 3 | Água. |

### LiveExplosion

O que uma explosão faz com os blocos, `Level.ExplosionInteraction`.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | Nada. |
| `block` | 1 | Quebra-os, como uma cama. |
| `mob` | 2 | Quebra-os onde as criaturas podem. |
| `tnt` | 3 | Quebra-os, como a dinamite. |
| `trigger` | 4 | Aciona-os, como uma carga de vento. |

### LiveLight

Que luz `live_light` lê.

| Valor | Número | Significado |
| --- | --- | --- |
| `sky` | 0 | A do céu, sem diminuir à noite. |
| `block` | 1 | A que os blocos dão. |
| `both` | 2 | `getMaxLocalRawBrightness`: a mais clara das duas, com a do céu tão escura quanto está agora. |

### LiveEntities

Que entidades `live_entities` dá. Um conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `players` | 1 | Jogadores. |
| `items` | 2 | Entidades de item. |
| `living` | 4 | Outras entidades vivas. |
| `own` | 8 | Entidades dos tipos do plugin. |
| `others` | 16 | As demais. |

### LiveRemove

Como `live_entity_remove` retira uma entidade.

| Valor | Número | Significado |
| --- | --- | --- |
| `discard` | 0 | Desaparece, como com `discard`. |
| `kill` | 1 | Morre, como com `kill`, soltando o que solta. |

### LivePlace

Como `live_entity_place` move uma entidade.

| Valor | Número | Significado |
| --- | --- | --- |
| `set` | 0 | `setPos` e sua rotação: os clientes a veem se mover até lá. Para um jogador, só o lado do servidor muda. |
| `teleport` | 1 | `teleportTo`: os clientes a veem lá na hora. |

### LiveMover

O que move uma entidade, `MoverType`.

| Valor | Número | Significado |
| --- | --- | --- |
| `self` | 0 | Ela mesma. |
| `player` | 1 | Um jogador. |
| `piston` | 2 | Um pistão. |
| `shulker_box` | 3 | Uma caixa de shulker. |
| `shulker` | 4 | Um shulker. |

### LiveField

Campo numérico de uma entidade. Os indicadores valem 0 ou 1. As distâncias são medidas em blocos.

| Valor | Número | Significado |
| --- | --- | --- |
| `on_ground` | 0 | Se está no chão. |
| `fall_distance` | 1 | Quanto já caiu, em blocos. |
| `fire_ticks` | 2 | Por quantos ticks queima. |
| `no_gravity` | 3 | Se a gravidade não a puxa. |
| `air` | 4 | Seu ar, em ticks. |
| `invulnerable` | 5 | Se não pode sofrer dano. |
| `silent` | 6 | Se não faz sons. |
| `glowing` | 7 | Se brilha. |
| `invisible` | 8 | Se é invisível. |
| `head_yaw` | 9 | O giro da sua cabeça, em graus. Uma entidade do próprio plugin tem um a partir da primeira vez que é definido, enviado como o de uma entidade viva. Não é salvo. |
| `body_yaw` | 10 | O giro do seu corpo, em graus. Não é enviado, pois os clientes o calculam sozinhos, e não faz nada para uma entidade do próprio plugin. |
| `health` | 11 | Sua vida, em meios corações. |
| `item_age` | 12 | A idade de uma entidade de item, em ticks. |
| `pickup_delay` | 13 | Por quantos ticks uma entidade de item não pode ser recolhida. |
| `portal_cooldown` | 14 | Por quantos ticks não pode usar um portal. |
| `exhaustion` | 15 | O que se soma à exaustão de um jogador; cada 4 tiram um ponto de saturação ou de comida. |
| `no_physics` | 16 | Se atravessa blocos. |
| `sneaking` | 17 | Se está agachada. |
| `fire_immune` | 18 | Se o fogo não fere uma entidade de item, um jogador ou uma entidade do próprio plugin. O de um jogador e o de uma entidade do próprio plugin não são salvos. |
| `gliding` | 64 | Se uma entidade viva plana, com ou sem élitros. O servidor faz parar no tick seguinte um jogador que não pode planar. |
| `closed` | 65 | Se nada pode montar nela a não ser por `live_entity_ride` com `force` ou por `/ride`. As entidades do próprio plugin são sempre assim. Não é salvo. |
| `shaken` | 66 | Um barco ou um carrinho treme como um que foi golpeado, com este dano acumulado, que diminui 1 por tick: ele quebra quando o próximo golpe passa de 40. |
| `sitting` | 67 | Se um lobo, um gato, um papagaio ou um náutilo está na pose sentada. Desde a 1.175, também se uma raposa ou um panda está sentado. |
| `float_ticks` | 68 | Por quantos ticks um jogador flutuou no ar, por si mesmo e no que conduz: o servidor expulsa quem flutua por mais de 80. Defina 0 a cada tick para quem é mantido no ar. |
| `furnace_fuel` | 69 | O combustível de um carrinho com fornalha, em ticks. |
| `step_height` | 70 | O valor base do atributo de altura do passo de uma entidade viva, em blocos. É salvo. |
| `xxa` | 71 | Como uma criatura anda sozinha para a sua esquerda, `xxa`, abaixo de 0 para a direita, até decidir seu próximo movimento. |
| `zza` | 72 | Como uma criatura anda sozinha para a frente, `zza`, abaixo de 0 para trás, até decidir seu próximo movimento. |
| `no_action_time` | 73 | Por quantos ticks uma entidade viva não fez nada: uma criatura acima de 100 não passeia, e para as demais isso não muda nada. |
| `breathes` | 74 | Como um jogador respira: 0 como no vanilla, 1 também debaixo d'água, como com respiração aquática, 2 de jeito nenhum, como se seus olhos estivessem debaixo d'água, onde quer que esteja. Não é salvo. |
| `unseen` | 75 | Se as criaturas só veem um jogador a até 2 blocos, `getVisibilityPercent` 0, e as que o perseguem ou estão com raiva dele o deixam a cada 16 dos seus ticks. Não é salvo. |
| `box_width` | 76 | A largura da caixa de um jogador, em blocos, no lugar da largura da sua pose, ou 0 para voltar a ela. Não é salvo. |
| `box_height` | 77 | A altura da caixa de um jogador, em blocos, no lugar da altura da sua pose, ou 0 para voltar a ela. Não é salvo. |
| `box_eyes` | 78 | A que altura dos pés estão os olhos de um jogador, em blocos, no lugar da altura da sua pose, ou 0 para voltar a ela. Não é salvo. |
| `heavy` | 79 | Se um jogador debaixo d'água conta como se não estivesse, `isUnderWater`, de modo que anda ali e não começa a nadar. Sua respiração e a velocidade com que cava não seguem isso. Não é salvo. |
| `damage_cooldown` | 80 | Por quantos ticks mais uma entidade viva só recebe o dano que passa do último que sofreu, `damageCooldownTime`: conta enquanto está acima de 10. |
| `needs_sync` | 81 | Se sua posição e seu movimento são enviados na próxima atualização, `needsSync`, mesmo que ainda não fosse a vez. |
| `fishing_max_distance` | 82 | O quanto este anzol pode ficar longe de quem o lançou, em blocos, acima de 0 e até 512. Começa em 32. O novo limite é verificado no próximo tick ou ao recolher a linha. |
| `air_drag` | 83 | Somente leitura. Fração da velocidade vertical mantida no ar, incluindo o modificador atual da resistência do ar para seres vivos. |
| `default_gravity` | 84 | Somente leitura. Gravidade em blocos por tick ao quadrado, mesmo quando está desativada. Inclui os modificadores atuais dos atributos e a gravidade menor de um carrinho na água. |
| `gravity` | 85 | Somente leitura. O mesmo número, ou 0 enquanto a gravidade está desativada. Não inclui efeitos como queda lenta. |
| `interested` | 86 | Se uma raposa ou um lobo inclina a cabeça. Uma raposa com IA e sem um alvo vivo para no tick seguinte. |
| `crouching` | 87 | Se uma raposa está agachada. Com IA e sem um alvo vivo, ela para no tick seguinte. |
| `sleeping` | 88 | Se uma raposa está dormindo. Com IA, ela acorda com água, tempestade ou um alvo. |
| `pouncing` | 89 | Se uma raposa está dando o bote. Isso só muda a pose e não a faz saltar. |
| `faceplanted` | 90 | Se uma raposa está com a cabeça presa na neve. Com IA, ela se solta depois de uns 2 segundos. |
| `defending` | 91 | Se uma raposa defende alguém em quem confia. Isso acaba quando ela perde o alvo. |
| `rolling` | 92 | Se um panda está rolando. Dura 32 ticks e depois acaba. |
| `on_back` | 93 | Se um panda está deitado de costas. |
| `sneezing` | 94 | Se um panda está prestes a espirrar. Escrever 0 interrompe isso e define `sneeze_ticks` como 0. |
| `sneeze_ticks` | 95 | Há quantos ticks um panda está prestes a espirrar, de 0 a 20. Enquanto `sneezing` estiver ativo, ele espirra no tick depois do 20. |
| `eating_ticks` | 96 | Há quantos ticks um panda está comendo, de 0 a 32767, ou 0 se não estiver. Se ele não estiver sentado ou não segurar nada, para no tick seguinte. |
| `unhappy_ticks` | 97 | Por quantos ticks um panda ainda balança a cabeça, de 0 a 32767. |
| `lying` | 98 | Se um gato está deitado. |
| `head_up` | 99 | Se um gato está relaxado com a cabeça erguida, como logo antes de se deitar em uma cama. |
| `rearing` | 100 | Se um cavalo, um burro, uma mula, um cavalo morto-vivo ou um urso-polar está em pé nas patas traseiras. Um cavalo fica assim até você escrever 0, alguém montar nele ou ele empinar sozinho. |
| `dashing` | 101 | Se um camelo ou um náutilo está se impulsionando. Escrever 1 inicia a recarga do impulso, mas não empurra o animal. |
| `dancing` | 102 | Se um allay ou um piglin está dançando. Escrever 0 o faz parar. Com 1, um piglin dança até você o parar. `live_mob_spot_set` com uma jukebox faz um allay começar. |
| `playing_dead` | 103 | Se um axolote está se fingindo de morto. Com IA, escrever 1 dura 200 ticks, como depois de levar um golpe. |
| `shivering` | 104 | Se um lavagante está tremendo e mais lento. Com IA, ele verifica de novo a cada tick onde está. |
| `resting` | 105 | Se um morcego está pendurado descansando. Com IA, ele sai voando se não houver um bloco sólido acima dele. |
| `sniffer_state` | 106 | O que um farejador faz: 0 nada, 1 fica contente, 2 fareja, 3 cheira, 4 procura, 5 escava, 6 se levanta. Dá para ouvir quando passa para 1, 2, 3 ou 6. Ao escavar, ele solta uma semente depois de 120 ticks. |
| `golem_state` | 107 | O que um golem de cobre faz em um baú: 0 nada, 1 pega um item, 2 não encontra nenhum, 3 guarda um item, 4 não tem espaço para ele. |
| `wet` | 108 | Somente leitura. Se um lobo está molhado, até terminar de se sacudir. |
| `max_temper` | 109 | Somente leitura. O maior temperamento que um cavalo, camelo ou lhama do seu tipo pode ter. Quanto mais perto desse valor, mais fácil é domar o animal. |
| `going_home` | 110 | Somente leitura. Se uma tartaruga está a caminho da praia onde nasceu. |
| `laying_egg` | 111 | Somente leitura. Se uma tartaruga está cavando para botar seus ovos. |
| `school_size` | 112 | Somente leitura. Quantos peixes há no cardume que este bacalhau, salmão ou peixe tropical lidera, contando com ele, ou 1. |
| `max_school_size` | 113 | Somente leitura. Quantos peixes do seu tipo um cardume pode ter. |
| `shearable` | 114 | Somente leitura. Se uma tesoura faria algo agora em uma ovelha, mooshroom, pantanoso, golem de neve, cubo de enxofre ou golem de cobre. |
| `can_explode` | 115 | Somente leitura. Se um cubo de enxofre contém um bloco que explode e ainda não foi aceso. |
| `aggressive` | 116 | Se um mob está agressivo, como enquanto ataca: um zumbi levanta os braços e um esqueleto mira. Com IA, o ataque dele muda isso de novo. |
| `screaming` | 117 | Se um enderman está de boca aberta e grita em vez de fazer os sons de sempre. Com IA, isso muda quando ele encontra ou perde um alvo. |
| `stared_at` | 118 | Se um enderman percebeu o olhar de um jogador. Com IA, isso acaba quando ele perde o alvo. |
| `charging` | 119 | Se um vex está investindo, um ghast está prestes a atirar, ou um piglin ou um saqueador está carregando a besta. Ligar isso muda a aparência do mob e não inicia nenhum ataque. |
| `spell` | 120 | O feitiço que um invocador ou um ilusionista mostra: 0 nenhum, 1 invocar vexes, 2 presas, 3 deixar uma ovelha vermelha, 4 desaparecer, 5 cegar. Nada é lançado. Com IA, o fim do próximo feitiço define 0. |
| `celebrating` | 121 | Se uma bruxa, um illager ou um devastador está comemorando, como os invasores fazem quando uma vila cai. |
| `laser` | 122 | Se o laser de um guardião está ligado. Escrever 1 o aponta para o alvo do guardião, ou resulta em `conflict` enquanto ele não tiver nenhum. |
| `portals` | 123 | Se um wither pode atravessar portais. Ele só pode se você ligar isso, e não é salvo. |
| `drinking_ticks` | 124 | Por quantos ticks uma bruxa ainda bebe a poção, de 0 a 32767, ou 0 enquanto não bebe. Escrever resulta em `conflict` enquanto a bruxa não bebe. |
| `laser_ticks` | 125 | Há quantos ticks um guardião está atacando, a partir de -10, e -10 enquanto não ataca. O laser liga em 0 e acerta em 80, ou em 60 no caso de um guardião-mestre. Escrever resulta em `conflict` enquanto ele não ataca. |
| `dance_ticks` | 126 | Por quantos ticks um piglin ainda dança. Escrever 0 o faz parar, e 2147483647 dura até você o parar. |
| `ticks_outside_raid` | 127 | A contagem de um invasor para deixar a invasão, de 0 a 32767. A invasão a aumenta enquanto o invasor fica parado fora de uma vila, e o libera em 30. |
| `gone_in_peaceful` | 128 | Somente leitura. Se a dificuldade pacífica remove um mob desse tipo. |
| `moving` | 129 | Somente leitura. Se um guardião está nadando para algum lugar. |
| `active` | 130 | Somente leitura. Se um rangente está ativo, como fica depois que um jogador próximo olha para ele. |
| `drinking` | 131 | Somente leitura. Se uma bruxa está bebendo uma poção, inclusive no último tick, quando a contagem já chegou a zero. |

### LiveSlot

Onde uma entidade tem uma pilha.

| Valor | Número | Significado |
| --- | --- | --- |
| `main_hand` | 0 | Sua mão principal. |
| `off_hand` | 1 | Sua mão secundária. |
| `feet` | 2 | Seus pés. |
| `legs` | 3 | Suas pernas. |
| `chest` | 4 | Seu peito. |
| `head` | 5 | Sua cabeça. |
| `body` | 6 | Seu corpo, como a armadura de um cavalo. |
| `saddle` | 7 | Sua sela. |
| `item` | 8 | Um item solto, o item de um mostrador ou de uma moldura, a pilha recolhida de uma flecha ou de um tridente, a de uma bola de fogo pequena ou grande ou o primeiro campo `item` de um tipo do plugin. Antes de 1.93, só o item solto e o tipo do plugin: os demais davam `bad_argument`. |

### LiveActKind

O que `live_act` faz.

| Valor | Número | Significado |
| --- | --- | --- |
| `use_item_on` | 0 | Usa o bloco da posição e depois a pilha nele, como um clique direito. |
| `use_item` | 1 | Usa a pilha no ar. |
| `use_entity` | 2 | Usa a entidade e depois a pilha nela. |
| `attack_entity` | 3 | Golpeia a entidade. |
| `hit_block` | 4 | Começa a quebrar o bloco, como um clique esquerdo, sem quebrá-lo. |
| `break_block` | 5 | Quebra o bloco com a pilha, `ServerPlayerGameMode.destroyBlock`. |
| `place_only` | 6 | Usa a pilha no bloco sem usar o bloco antes. |
| `use_block` | 7 | Usa o bloco com a pilha, `useItemOn` e depois `useWithoutItem`, e nada mais, esteja agachado ou não. |
| `eat` | 8 | Faz o jogador `entity` comer ou beber na hora uma unidade da pilha, `finishUsingItem`. Não faz nada com comida que ele não pode comer nem com uma pilha que não é uma coisa nem outra. Só `entity` e a ação são lidos, e o que sobra e não cabe na pilha fica com o jogador. |

### LiveMenuInput

O que um jogador fez em um menu do plugin, `ContainerInput`.

| Valor | Número | Significado |
| --- | --- | --- |
| `pickup` | 0 | Clicou em um slot. |
| `quick_move` | 1 | Clicou em um slot com shift. |
| `swap` | 2 | Apertou uma tecla de número ou a da mão secundária sobre um slot. |
| `clone` | 3 | Clicou em um slot com o botão do meio. |
| `throw` | 4 | Apertou a tecla de largar sobre um slot. |
| `quick_craft` | 5 | Arrastou sobre slots. |
| `pickup_all` | 6 | Clicou duas vezes em um slot. |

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

### ProjectilePhase

O que o jogador está prestes a fazer com o item.

| Valor | Número | Significado |
| --- | --- | --- |
| `load` | 0 | Carregar uma besta. |
| `launch` | 1 | Disparar uma salva ou lançar um único projétil. |

### FishingHookState

O estado do anzol.

| Valor | Número | Significado |
| --- | --- | --- |
| `flying` | 0 | O anzol está no ar. |
| `hooked` | 1 | O anzol fisgou uma entidade. |
| `bobbing` | 2 | O anzol está boiando. |

### LiveRaidStatus

A situação da invasão de um invasor.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | Fora de uma invasão. |
| `ongoing` | 1 | Ainda em andamento. |
| `victory` | 2 | Os jogadores venceram. |
| `loss` | 3 | Os invasores venceram. |
| `stopped` | 4 | Cancelada. |

### QuitCause

Por que um jogador saiu.

| Valor | Número | Significado |
| --- | --- | --- |
| `disconnected` | 0 | A outra ponta fechou a conexão ou a causa exata é desconhecida. |
| `kicked` | 1 | Uma expulsão, um banimento ou a remoção da lista de jogadores permitidos encerrou a sessão. |
| `timed_out` | 2 | O prazo de leitura ou de resposta ao keep-alive expirou. |
| `fault` | 3 | Houve uma falha ao ler, processar ou codificar um pacote. |
| `server` | 4 | O servidor encerrou a sessão por outro motivo, como o envio de mensagens demais. |
| `transferred` | 5 | O gateway liberou o jogador para outro servidor. |
| `replaced` | 6 | A mesma conta entrou de novo, aqui ou em outro servidor da rede. |
| `idle` | 7 | O jogador ficou inativo por mais tempo do que o servidor permite. |

### FishingHookProgress

Uma mudança enquanto o anzol boia na água. Versões futuras podem acrescentar outros.

| Valor | Número | Significado |
| --- | --- | --- |
| `lured` | 0 | Um peixe começa a se aproximar do anzol. |
| `bite` | 1 | Um peixe morde a isca. O jogador pode puxá-lo. |
| `missed` | 2 | O peixe escapou antes que o jogador recolhesse a linha. |

### HealSource

O que restaura a vida em `entity_heal`. Versões futuras podem acrescentar outros.

| Valor | Número | Significado |
| --- | --- | --- |
| `regeneration` | 0 | O efeito de regeneração cura a entidade. |
| `passive` | 1 | Uma criatura recupera vida por conta própria. |
| `wither_spawn` | 2 | Um wither se cura ao surgir. |
| `instant_effect` | 3 | Um efeito instantâneo restaura a vida. |
| `peaceful` | 4 | O jogador recupera vida porque a dificuldade está no modo pacífico. |
| `food` | 5 | Um jogador recupera vida com a alimentação ou a saturação. |
| `interaction` | 6 | Um jogador alimenta ou conserta uma criatura. |
| `wither_skull` | 7 | Um crânio de wither mata uma entidade e cura quem o disparou. |

### LiveExplodeFlag

Do que os `flags` de `live_explode_with_source` são feitos. Versões posteriores podem adicionar outros.

| Valor | Número | Significado |
| --- | --- | --- |
| `include_source` | 1 | A explosão também pode ferir e empurrar a entidade de origem. Valem as proteções habituais. |
| `require_owner` | 2 | Atribui o dano da TNT ativada ou de um projétil ao dono carregado no mesmo mundo. Se o dono não for encontrado, impede a explosão. |

### PauseHold

Os dois valores especiais de `ticks` em `server_pause_hold`.

| Valor | Número | Significado |
| --- | --- | --- |
| `release` | 0 | Retira o pedido deste plugin. |
| `until_released` | 4294967295 | Vale até o plugin retirar o pedido. |

### NetPayloadKind

Origem da chamada de rede. Versões futuras podem incluir mais casos, mas uma entrada que já tem um deles o mantém.

| Valor | Número | Significado |
| --- | --- | --- |
| `task_start` | 1 | Uma tarefa de configuração começa. A entrada lista os canais anunciados pelo cliente, separados por bytes NUL. |
| `task_reply` | 2 | Uma tarefa de configuração recebe o canal como uma string do protocolo seguida pelos dados. |
| `login_declined` | 3 | O cliente recusou uma consulta de login. A entrada está vazia. |
| `login_reply` | 4 | O cliente respondeu a uma consulta de login. A resposta pode estar vazia. |
| `config_payload` | 5 | Um canal recebeu dados na configuração fora da tarefa em andamento do seu proprietário. |
| `play_payload` | 6 | Um canal recebeu dados durante o jogo. |

### SoundFlag

Do que `flags` de `SoundOptions` é feito. Um conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `seed` | 1 | Usa `seed`, inclusive zero. |
| `inline` | 2 | Envia a definição completa, mesmo que o cliente conheça o som por um ID. |
| `range` | 4 | Usa `range`. Exige `inline`. |

### StatisticEdit

Alteração direta de uma estatística do jogador.

| Valor | Número | Significado |
| --- | --- | --- |
| `set` | 1 | Substitui a contagem por um valor não negativo. |
| `increase` | 2 | Soma um valor positivo. |
| `decrease` | 3 | Subtrai um valor positivo. |

### LootAdd

De que se compõe `flags` em `loot_table_add`. Um conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `data_packs` | 1 | Adiciona os grupos também onde a tabela vem de um dos pacotes de dados do mundo. |

### LiveMobLink

Outra entidade à qual um mob está ligado ou que ele persegue, para `live_mob_link`.

| Valor | Número | Significado |
| --- | --- | --- |
| `tongue_target` | 0 | O alvo da língua de um sapo. |
| `caravan_head` | 1 | A lhama que esta lhama segue. |
| `caravan_tail` | 2 | Somente leitura. A lhama que segue esta lhama. |
| `school_leader` | 3 | Somente leitura. O peixe que este bacalhau, salmão ou peixe tropical segue. |
| `target` | 4 | Somente leitura. Quem um mob persegue. |
| `wololo_target` | 5 | A ovelha que um invocador deixa vermelha com seu feitiço. |
| `head_target` | 6 | Quem a cabeça do meio de um wither persegue. Com IA, o tick seguinte a devolve ao alvo do próprio wither. |
| `left_head_target` | 7 | Quem a cabeça esquerda de um wither persegue. Com IA, a cabeça atira enquanto o alvo estiver à vista a até 30 blocos e, caso contrário, desiste dele. |
| `right_head_target` | 8 | O mesmo para a cabeça direita de um wither. |

### LiveMobSpot

Um bloco que um mob tem em mente, para `live_mob_spot`.

| Valor | Número | Significado |
| --- | --- | --- |
| `jukebox` | 0 | A jukebox ao som da qual um allay dança. |
| `flight` | 1 | O bloco para o qual um morcego voa. Muitas vezes ele escolhe outro sozinho. |
| `treasure` | 2 | O tesouro ao qual um golfinho leva. Quando é alimentado e parte, ele procura um novo. |

### LiveRaidCount

O que `live_raid_set` muda em uma invasão.

| Valor | Número | Significado |
| --- | --- | --- |
| `omen` | 0 | O nível de presságio, de 0 a 5. Acima de 1, ela tem uma onda bônus e, depois que essa onda vem, o nível continua acima de 1. |
| `waves` | 1 | Quantas ondas ela tem antes da bônus, de 1 a 32767 e não menos do que as que já vieram. Uma onda depois da sétima tem poucos invasores ou nenhum, assim como a onda bônus depois dela. |

### BlockCheck

Como um estado de bloco ficaria em uma posição, nos bits de `block_check`. Teste só os bits de que precisa, pois versões futuras podem definir outros. Um conjunto de bits.

| Valor | Número | Significado |
| --- | --- | --- |
| `survives` | 1 | Ele pode ficar ali, como uma tocha em cima de pedra. Haver outra coisa no lugar não conta. |
| `suffocates` | 2 | Quem estiver com a cabeça dentro sufoca. Uma caixa de shulker precisa estar fechada. |

### RecipeStation

Quais receitas testar com `live_station_preview`.

| Valor | Número | Significado |
| --- | --- | --- |
| `furnace` | 0 | Fundição na fornalha. |
| `blast_furnace` | 1 | Fundição no alto-forno. |
| `smoker` | 2 | Defumação no defumador. |
| `campfire` | 3 | Cozimento na fogueira. |
| `stonecutter` | 4 | Todas as receitas compatíveis do cortador de pedras, na ordem do menu. |
| `smithing` | 5 | A primeira receita de transformação ou de acabamento de armadura compatível na bancada de ferraria. |
| `brewing` | 6 | A primeira receita de poção compatível com a garrafa e o reagente. |

### FishingHookTimer

A contagem regressiva de um anzol que boia. Só uma corre por vez, e só enquanto o anzol está na água.

| Valor | Número | Significado |
| --- | --- | --- |
| `none` | 0 | Nenhuma contagem está correndo. Um anzol que boia recebe a próxima espera no próximo tick em que estiver na água. |
| `wait` | 1 | Até um peixe começar a se aproximar. |
| `approach` | 2 | Até o peixe que se aproxima morder. |
| `bite` | 3 | Até o peixe escapar. Enquanto isso, o pescador pode puxá-lo. |

### PlayerView

O que o cliente de um jogador fica sabendo sobre outro jogador ou uma entidade, para `player_set_view`. Versões futuras podem adicionar mais valores.

| Valor | Número | Significado |
| --- | --- | --- |
| `shown` | 0 | Como sem o plugin. |
| `unlisted` | 1 | Um jogador que está fora da lista Tab, mas continua visível no mundo. |
| `hidden` | 2 | Não aparece de forma alguma. Um jogador também fica fora da lista Tab e da barra localizadora. |
| `hidden_unlisted` | 3 | Oculto e também fora da lista de jogadores. Apenas para jogadores. |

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

### BlockEntityCall

O que uma entidade fez a um bloco personalizado, depois do bit de callback de 4 bytes. 80 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O handle do mundo. |
| `x` | `i32` | 8 | Coordenada X. |
| `y` | `i32` | 12 | Coordenada Y. |
| `z` | `i32` | 16 | Coordenada Z. |
| `state` | `u32` | 20 | O ID de estado de bloco em tempo de execução. |
| `entity` | `u64` | 24 | O identificador da entidade, também a de um jogador. |
| `by` | `u64` | 32 | O identificador do jogador que a entidade é, ou que está por trás dela, ou 0. |
| `side` | `u32` | 40 | O lado que encontrou: 0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste. |
| `reserved` | `u32` | 44 | Zero. |
| `amount` | `f64` | 48 | Quanto, como o callback diz. |
| `at_x` | `f64` | 56 | Onde a entidade estava, ou onde atingiu, X. |
| `at_y` | `f64` | 64 | Onde a entidade estava, ou onde atingiu, Y. |
| `at_z` | `f64` | 72 | Onde a entidade estava, ou onde atingiu, Z. |

### ItemUseCall

O uso de um item personalizado, depois do bit de callback de 4 bytes. Em seguida vem a pilha em uso, como as funções live a recebem. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O handle do mundo. |
| `player` | `u64` | 8 | O handle do jogador. |
| `hand` | `u32` | 16 | 0 para a mão principal e 1 para a secundária. |
| `remaining` | `i32` | 20 | Quantos ticks do uso restam. |
| `duration` | `i32` | 24 | Quantos ticks o uso dura. |
| `reserved` | `u32` | 28 | Zero. |

### ItemClickCall

Um clique em um menu sobre o qual um item personalizado é consultado, depois do bit de callback de 4 bytes. Em seguida vêm o que o slot contém e depois o que o cursor carrega, cada um uma pilha precedida do seu tamanho como `u32` little-endian. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O handle do mundo. |
| `player` | `u64` | 8 | O handle do jogador. |
| `slot` | `u32` | 16 | O slot do menu que foi clicado. |
| `button` | `u32` | 20 | 0 para o botão principal, 1 para o secundário. |
| `changeable` | `u32` | 24 | 1 se o jogador pode pegar o que está no slot e pôr de volta, `allowModification`, senão 0. |
| `reserved` | `u32` | 28 | Zero. |

### ItemDispenseCall

Um ejetor prestes a soltar um item personalizado, depois do bit de callback de 4 bytes. Em seguida vem a pilha inteira do seu slot. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O handle do mundo. |
| `x` | `i32` | 8 | O X do ejetor. |
| `y` | `i32` | 12 | O Y do ejetor. |
| `z` | `i32` | 16 | O Z do ejetor. |
| `side` | `u32` | 20 | O lado para o qual aponta, na ordem de `Direction`. |
| `slot` | `u32` | 24 | O slot do ejetor. |
| `reserved` | `u32` | 28 | Zero. |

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
| `moved` | `u32` | 28 | Como veio ou se foi, em bits: `BlockPlaceFlag`. |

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

O callback `hurt` de uma entidade personalizada, após os 4 bytes que codificam o bit do callback. Roda após a cadeia de combate; 1 aceita o golpe e 0 ou nenhuma resposta o ignora. 48 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | O handle da entidade. |
| `world` | `u64` | 8 | O handle do mundo. |
| `damage_type` | `u64` | 16 | O handle `registry_entry` do tipo de dano. |
| `attacker` | `u64` | 24 | O handle do atacante, ou 0 se não houver atacante. |
| `amount` | `f32` | 32 | A quantidade de dano. |
| `reserved` | `u32` | 36 | Zero. |
| `direct` | `u64` | 40 | O identificador da entidade que o causou, `getDirectEntity`, como a flecha do atacante, ou 0 para nenhuma. |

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

### Aabb

Uma caixa entre dois cantos. 48 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `min_x` | `f64` | 0 | O valor mínimo de X. |
| `min_y` | `f64` | 8 | O valor mínimo de Y. |
| `min_z` | `f64` | 16 | O valor mínimo de Z. |
| `max_x` | `f64` | 24 | O valor máximo de X. |
| `max_y` | `f64` | 32 | O valor máximo de Y. |
| `max_z` | `f64` | 40 | O valor máximo de Z. |

### LiveWorld

A hora, o clima e a altura de um mundo. 64 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `game_time` | `i64` | 0 | Por quantos ticks já executou, `getGameTime`. |
| `day_time` | `i64` | 8 | A hora do seu relógio, `getOverworldClockTime` no overworld, em ticks. |
| `seed` | `i64` | 16 | Sua semente. |
| `rain` | `f32` | 24 | Com que força chove, de 0 a 1. |
| `thunder` | `f32` | 28 | Com que força troveja, de 0 a 1. |
| `min_y` | `i32` | 32 | Seu bloco mais baixo. |
| `height` | `i32` | 36 | Quantos blocos tem de altura. |
| `sea_level` | `i32` | 40 | Seu nível do mar. |
| `sky_darken` | `i32` | 44 | Quanto mais escuro que ao meio-dia está seu céu, `getSkyDarken`. |
| `difficulty` | `u32` | 48 | Sua dificuldade: 0 pacífico, 1 fácil, 2 normal, 3 difícil. |
| `flags` | `u32` | 52 | Bits: 1 chove, 2 há trovoada, 4 tem céu, 8 tem teto, 16 a água evapora nele, 32 seu tempo corre, 64 os ticks do servidor estão congelados, e as regras de jogo 128 `block_drops`, 256 `water_source_conversion`, 512 `lava_source_conversion`, 1024 `entity_drops` e 2048 `mob_griefing`, e 4096 o experimento `minecart_improvements`, `useExperimentalMovement`. |
| `tick_rate` | `f32` | 56 | Ticks por segundo, 20 normalmente. |
| `max_entity_cramming` | `i32` | 60 | A regra de jogo `max_entity_cramming`. |

### LiveMap

O que um mapa tem. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O identificador do mundo a que pertence, ou 0 se ele não está aberto. |
| `center_x` | `i32` | 8 | O X do seu centro. |
| `center_z` | `i32` | 12 | O Z do seu centro. |
| `scale` | `u32` | 16 | Sua escala, de 0 a 4: cada pixel tem de lado 1 deslocado à esquerda por ela, em blocos. |
| `counted` | `i32` | 20 | Quantas das suas decorações contam para o seu limite, `trackCount`. O vanilla não adiciona nenhum estandarte acima de 256, `isTrackedCountOverLimit`. |
| `flags` | `u32` | 24 | Bits: 1 está bloqueado, 2 mostra quem o carrega e suas molduras, 4 mostra-os por mais longe que estejam. |
| `reserved` | `u32` | 28 | Zero. |

### LivePortalExit

Aonde um portal leva. 40 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O handle do mundo. |
| `x` | `f64` | 8 | Coordenada X. |
| `y` | `f64` | 16 | Coordenada Y. |
| `z` | `f64` | 24 | Coordenada Z. |
| `yaw` | `f32` | 32 | Quanto gira, em graus. |
| `reserved` | `u32` | 36 | Zero. |

### LiveHit

Onde uma linha encontrou um bloco. 48 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Onde o encontrou, X, ou o fim da linha. |
| `y` | `f64` | 8 | Onde o encontrou, Y, ou o fim da linha. |
| `z` | `f64` | 16 | Onde o encontrou, Z, ou o fim da linha. |
| `block_x` | `i32` | 24 | O X do bloco. |
| `block_y` | `i32` | 28 | O Y do bloco. |
| `block_z` | `i32` | 32 | O Z do bloco. |
| `side` | `u32` | 36 | O lado que encontrou: 0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste. |
| `hit` | `u32` | 40 | 1 se encontrou um bloco, senão 0. |
| `inside` | `u32` | 44 | 1 se a linha começa dentro do bloco, senão 0. |

### LiveEntity

Uma entidade como está agora. 248 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | O handle da entidade. |
| `kind` | `u64` | 8 | O handle `registry_entry` do tipo de entidade. |
| `uuid_most` | `u64` | 16 | A metade mais significativa do UUID da entidade. |
| `uuid_least` | `u64` | 24 | A metade menos significativa do UUID da entidade. |
| `world` | `u64` | 32 | O mundo em que está. |
| `vehicle` | `u64` | 40 | Aquilo em que está montada, o dragão do End de que uma parte é, ou 0. |
| `x` | `f64` | 48 | Coordenada X. |
| `y` | `f64` | 56 | O Y, dos seus pés. |
| `z` | `f64` | 64 | Coordenada Z. |
| `vx` | `f64` | 72 | A velocidade em X, em blocos por tick. A de um jogador é o quanto se moveu por último. |
| `vy` | `f64` | 80 | Velocidade no eixo Y, em blocos por tick. |
| `vz` | `f64` | 88 | Velocidade no eixo Z, em blocos por tick. |
| `min_x` | `f64` | 96 | O menor X da sua caixa. |
| `min_y` | `f64` | 104 | O menor Y da sua caixa. |
| `min_z` | `f64` | 112 | O menor Z da sua caixa. |
| `max_x` | `f64` | 120 | O maior X da sua caixa. |
| `max_y` | `f64` | 128 | O maior Y da sua caixa. |
| `max_z` | `f64` | 136 | O maior Z da sua caixa. |
| `fall_distance` | `f64` | 144 | Quanto já caiu, em blocos. |
| `yaw` | `f32` | 152 | Ângulo de rotação horizontal, em graus. |
| `pitch` | `f32` | 156 | Ângulo de inclinação vertical, em graus. |
| `head_yaw` | `f32` | 160 | O giro da sua cabeça, em graus. |
| `eye_height` | `f32` | 164 | A que altura dos pés estão seus olhos. |
| `health` | `f32` | 168 | Vida, ou 0 se não for uma entidade viva. |
| `step_height` | `f32` | 172 | Que altura sobe em um passo, `maxUpStep`. |
| `age` | `i32` | 176 | Há quantos ticks vive, ou a idade de uma entidade de item. |
| `id` | `i32` | 180 | Seu ID de rede. |
| `flags` | `u32` | 184 | Bits: 1 no chão, 2 agachada, 4 correndo, 8 em chamas, 16 invisível, 32 brilhando, 64 viva, 128 um jogador, 256 morta ou sumida, 512 uma entidade de item, 1024 na água, 2048 um filhote, 4096 sem gravidade, 8192 tem passageiros, 16384 outras colidem com ela, 32768 outras a empurram, 65536 um espectador, 131072 o fogo não a fere, 262144 os pistões a ignoram (`PushReaction.IGNORE_ENTITY`; empurram todas as outras), 524288 atravessa blocos (`noPhysics`), 1048576 plana, 2097152 seus olhos estão na água, 4194304 está na lava, 8388608 uma parte de um dragão do End. Uma que está agachada também não quica. |
| `item` | `u32` | 188 | O item de uma entidade de item, seu ID em tempo de execução, senão 0. |
| `xo` | `f64` | 192 | O X no início do seu último tick. |
| `yo` | `f64` | 200 | O Y no início do seu último tick. |
| `zo` | `f64` | 208 | O Z no início do seu último tick. |
| `leash_holder` | `u64` | 216 | A entidade que segura sua guia, ou 0. |
| `xxa` | `f32` | 224 | Como anda sozinha para a sua esquerda, `xxa`: 0 para uma que não anda assim e para jogadores, que são movidos pelos clientes. |
| `zza` | `f32` | 228 | Como anda sozinha para a frente, `zza`, como `xxa`. |
| `step_base` | `f32` | 232 | O valor base do seu atributo de altura do passo, que `live_entity_set` define, ou `step_height` para uma sem atributos. |
| `air` | `i32` | 236 | Seu ar, em ticks. |
| `no_action_time` | `i32` | 240 | Por quantos ticks uma criatura não fez nada, `getNoActionTime`. |
| `category` | `u32` | 244 | A categoria de criatura do seu tipo: 0 monstro, 1 animal, 2 ambiente, 3 axolotes, 4 aquática subterrânea, 5 aquática, 6 ambiente aquático, 7 outras. Todas menos a primeira são amistosas. |

### LivePlayer

Um jogador como está agora. 112 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | O handle do jogador. |
| `entity` | `u64` | 8 | O identificador da sua entidade. |
| `connection` | `u64` | 16 | O identificador da sua conexão. |
| `world` | `u64` | 24 | O mundo em que o jogador está. |
| `x` | `f64` | 32 | Coordenada X. |
| `y` | `f64` | 40 | O Y, dos seus pés. |
| `z` | `f64` | 48 | Coordenada Z. |
| `eye_y` | `f64` | 56 | O Y, dos seus olhos. |
| `block_reach` | `f64` | 64 | A que distância alcança blocos. |
| `entity_reach` | `f64` | 72 | A que distância alcança entidades. |
| `yaw` | `f32` | 80 | Ângulo de rotação horizontal, em graus. |
| `pitch` | `f32` | 84 | Ângulo de inclinação vertical, em graus. |
| `game_mode` | `u32` | 88 | O `GameMode` do jogador. |
| `selected` | `u32` | 92 | O slot da barra rápida que tem na mão, de 0 a 8. |
| `flags` | `u32` | 96 | Bits: 1 agachado, 2 correndo, 4 no chão, 8 voando, 16 pode construir, 32 não gasta o que coloca, 64 não pode sofrer dano, 128 nadando, 256 canhoto, 512 morto, 1024 usando um item, 2048 na água. |
| `food` | `i32` | 100 | Comida, de 0 a 20. |
| `levels` | `i32` | 104 | Níveis de experiência. |
| `using_ticks` | `i32` | 108 | Por quantos ticks mais usa o que segura. |

### LiveAct

O que `live_act` faz, onde e por quem. 104 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | A metade mais significativa do UUID do jogador para quem é feito, ou 0. |
| `owner_least` | `u64` | 8 | Sua metade menos significativa. |
| `entity` | `u64` | 16 | A entidade usada ou golpeada, ou 0. |
| `x` | `f64` | 24 | Onde está quem o faz, X. |
| `y` | `f64` | 32 | Onde está quem o faz, Y, o dos seus pés. |
| `z` | `f64` | 40 | Onde está quem o faz, Z. |
| `hit_x` | `f64` | 48 | Onde o clique atinge, X. |
| `hit_y` | `f64` | 56 | Onde o clique atinge, Y. |
| `hit_z` | `f64` | 64 | Onde o clique atinge, Z. |
| `yaw` | `f32` | 72 | Para que lado olha, em graus. |
| `pitch` | `f32` | 76 | Quanto olha para baixo, em graus. |
| `block_x` | `i32` | 80 | O X do bloco. |
| `block_y` | `i32` | 84 | O Y do bloco. |
| `block_z` | `i32` | 88 | O Z do bloco. |
| `kind` | `u32` | 92 | Um `LiveActKind`. |
| `side` | `u32` | 96 | O lado do bloco: 0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste. |
| `flags` | `u32` | 100 | Bits: 1 agachado, 2 como no modo criativo. |

### LiveMenuCall

A entrada das chamadas live `menu_click`, `menu_button` e `menu_close`. 24 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | O handle do jogador. |
| `window` | `u32` | 8 | O número da janela, dado por `live_menu_open`. |
| `slot` | `i32` | 12 | O slot clicado, ou -999 fora. O botão de `menu_button`. |
| `button` | `i32` | 16 | O botão do mouse, o slot da barra rápida ou a etapa de um arrasto, como o cliente envia. |
| `input` | `u32` | 20 | Um `LiveMenuInput`. |

### LiveEntityCall

O início da entrada das chamadas live sobre uma entidade. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | O handle da entidade. |
| `world` | `u64` | 8 | O handle do mundo. |
| `kind` | `u64` | 16 | O handle `registry_entry` do tipo de entidade. |
| `source` | `u64` | 24 | Quem está por trás, para `living_drops`, ou 0. |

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

### WorldState

A hora, o clima e as configurações de um mundo carregado. 48 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `time` | `i64` | 0 | Quantos ticks seu relógio já andou, 0 sem relógio. |
| `day` | `i64` | 8 | Os dias contidos em `time`, 0 quando `day_length` é 0. |
| `dimension_type` | `u64` | 16 | O handle `registry_entry` do seu tipo de dimensão. |
| `day_length` | `u32` | 24 | Os ticks de um dia em seu relógio, 24000 para o relógio do Overworld do vanilla, 0 para um relógio sem dias. |
| `moon_phase` | `u32` | 28 | 0 lua cheia, 1 minguante gibosa, 2 quarto minguante, 3 lua minguante, 4 lua nova, 5 lua crescente, 6 quarto crescente, 7 crescente gibosa. |
| `difficulty` | `u32` | 32 | 0 pacífico, 1 fácil, 2 normal, 3 difícil. |
| `flags` | `u32` | 36 | Bits de `WorldFlag`. |
| `reserved` | `u32[2]` | 40 | Zero. |

### BlockInfo

Como é um estado de bloco, igual onde quer que ele seja colocado. 96 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `block` | `u64` | 0 | O handle `registry_entry` do bloco. |
| `block_entity` | `u64` | 8 | O handle `registry_entry` do tipo da entidade de bloco dele, 0 para um bloco sem ela. |
| `fluid` | `u64` | 16 | O handle `registry_entry` do fluido dentro dele, como a água em um bloco alagado, 0 se não houver. |
| `state` | `u32` | 24 | O ID de estado de bloco em tempo de execução consultado. |
| `default_state` | `u32` | 28 | O estado padrão do bloco. |
| `flags` | `u32` | 32 | Bits de `BlockFlag`. |
| `push` | `u32` | 36 | O valor de `PushReaction`. |
| `hardness` | `f32` | 40 | Quanto custa quebrá-lo: 1.5 para a pedra, 0 para um bloco que quebra na hora, -1 para um que não pode ser quebrado. |
| `blast_resistance` | `f32` | 44 | Quanto ele resiste a uma explosão, 6 para a pedra. |
| `light` | `u32` | 48 | A luz que ele emite, de 0 a 15. |
| `opacity` | `u32` | 52 | A luz que ele tira do que passa por ele, de 0 a 15. |
| `fluid_amount` | `u32` | 56 | Quanto fluido há nele: 0 se não houver, 8 para uma fonte ou um fluido caindo. |
| `ignite_odds` | `u32` | 60 | Com que facilidade o fogo ao lado se espalha para ele, 0 para nunca. 5 para tábuas, 60 para grama baixa. |
| `burn_odds` | `u32` | 64 | Com que facilidade o fogo ao lado o consome, 0 para nunca. 20 para tábuas. |
| `sturdy` | `u32` | 68 | As faces que sustentam um bloco que precisa de uma face inteira, como uma alavanca, uma escada de mão ou uma tocha de parede, um bit cada: 1 baixo, 2 cima, 4 norte, 8 sul, 16 oeste, 32 leste. Uma tocha em pé ou um lampião precisa só do meio de uma face, então também pode ficar em uma cerca, que não tem nenhuma destas. |
| `item` | `u64` | 72 | O handle `registry_entry` do item que o coloca, como uma tocha para uma tocha de parede e sementes de trigo para o trigo, 0 se não houver, como com o fogo e a água. |
| `slipperiness` | `f32` | 80 | O quanto as coisas deslizam nele: 0.6 para a maioria dos blocos, 0.98 para o gelo, 0.989 para o gelo azul. |
| `map_color` | `u32` | 84 | A cor base com que os mapas o mostram, 0 para nenhuma, 1 para a grama e 12 para a água. Um mapa guarda este número vezes 4, mais o tom de 0 a 3. |
| `reserved` | `u32[2]` | 88 | Zero. |

### TaskInfo

Uma tarefa pendente do plugin que fez a chamada. 56 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `task` | `u64` | 0 | O identificador da tarefa. |
| `delay` | `u32` | 8 | Ticks até a execução, 0 se a hora já chegou. |
| `period` | `u32` | 12 | Ticks entre execuções, 0 para uma execução única. |
| `callback` | `u32` | 16 | O número do callback. |
| `owner` | `u32` | 20 | O tipo de proprietário, um `TaskOwner`. |
| `uuid_most` | `u64` | 24 | A metade mais significativa do UUID do jogador ou da entidade, ou 0 com outro dono. |
| `uuid_least` | `u64` | 32 | A metade menos significativa do UUID do jogador ou da entidade, ou 0 com outro dono. |
| `world` | `u64` | 40 | O handle do mundo do chunk, ou 0 com outro dono e se o mundo não estiver carregado. |
| `chunk_x` | `i32` | 48 | A coordenada X do chunk, ou 0 com outro dono. |
| `chunk_z` | `i32` | 52 | A coordenada Z do chunk, ou 0 com outro dono. |

### DataFolderStat

O que `data_folder_stat` encontrou. 24 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `size` | `u64` | 0 | O tamanho do arquivo em bytes, 0 para uma pasta. |
| `modified` | `i64` | 8 | Quando foi alterado pela última vez, em milissegundos desde 1970. |
| `kind` | `u32` | 16 | Um `DataFolderKind`. |
| `reserved` | `u32` | 20 | Zero. |

### GameEventInfo

Como o servidor avisa os ouvintes de um evento do jogo. 8 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `range` | `i32` | 0 | Raio em blocos usado para encontrar seções com ouvintes. Cada ouvinte também verifica o próprio alcance. |
| `frequency` | `i32` | 4 | Frequência de vibração de 1 a 15, ou 0 para um evento sem frequência de vibração. |

### LiveRaider

Participação de um invasor nas invasões do mundo dele. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | O identificador do mundo no qual o ID da invasão é válido. |
| `raid` | `i32` | 8 | O ID da invasão. Verifique `raid_status` primeiro, pois zero também pode ser um ID. |
| `wave` | `i32` | 12 | A onda à qual o invasor se juntou, ou zero fora de uma invasão. |
| `raid_status` | `u32` | 16 | Um `LiveRaidStatus`. É `none` se nenhuma invasão contar com esse invasor. |
| `leader` | `u32` | 20 | 1 se liderar esta onda. Um líder de patrulha nem sempre lidera uma onda. |
| `active` | `u32` | 24 | 1 se a invasão estiver em andamento. Continua 1 por um tempo depois que ela termina e é 0 enquanto o centro da invasão não está carregado. |
| `can_join` | `u32` | 28 | 1 se a criatura permitir o recrutamento. A vida, o tempo de inatividade e a posição também contam. |

### BlockConditions

Estado, bioma e clima de um bloco carregado. 24 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `biome` | `u64` | 0 | Identificador da entrada no registro do bioma determinado para este bloco exato. |
| `temperature` | `f32` | 8 | Temperatura após aplicar o modificador do bioma e o ajuste de altura em relação ao nível do mar deste mundo. |
| `downfall` | `f32` | 12 | Índice de precipitação do mesmo bioma, independentemente do tempo atual. |
| `state` | `u32` | 16 | ID do estado do bloco em tempo de execução. |
| `suffocating` | `u32` | 20 | 1 se o bloco causa sufocamento aqui, 0 caso contrário. Uma caixa de shulker precisa estar com a tampa fechada. |

### LiveRayHit

Um contato do segmento com um bloco ou fluido. 48 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | Coordenada X do contato. |
| `y` | `f64` | 8 | Coordenada Y do contato. |
| `z` | `f64` | 16 | Coordenada Z do contato. |
| `block_x` | `i32` | 24 | Coordenada X da célula. |
| `block_y` | `i32` | 28 | Coordenada Y da célula. |
| `block_z` | `i32` | 32 | Coordenada Z da célula. |
| `side` | `u32` | 36 | O lado que encontrou (0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste). |
| `fluid` | `u32` | 40 | 1 para um fluido, 0 para um bloco. |
| `inside` | `u32` | 44 | 1 se o ponto a um milésimo do percurso original estiver dentro da forma, ou 0 caso contrário. Com 1, esse ponto é o contato retornado. |

### WorldVoid

Dano do vazio a seres vivos em um mundo carregado. 16 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `offset` | `f64` | 0 | Altura relativa ao limite inferior de construção. Valores negativos colocam o limiar de dano abaixo desse limite. O valor padrão é -64. Só há dano abaixo do limiar. |
| `amount` | `f32` | 8 | Dano por golpe antes das regras normais. Zero evita o golpe. |
| `enabled` | `u32` | 12 | 1 com a regra ativa, 0 com ela desativada. |

### SoundOptions

Opções de variante, codificação e alcance do som. Deixe os campos não utilizados em zero. 16 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `seed` | `i64` | 0 | Com o bit 1, use esta semente, inclusive zero, sem consumir a sequência aleatória do mundo. |
| `range` | `f32` | 8 | Com o bit 4, raio finito e não negativo em blocos. Requer o bit 2. |
| `flags` | `u32` | 12 | Bits de `SoundFlag`: 1 para a semente, 2 para enviar a definição completa mesmo com um ID conhecido e 4 para um alcance fixo. Os demais bits são inválidos. |

### LiveProjectile

Estado atual do projétil. Campos sem uso valem zero. Valores com sinal são retornados como foram armazenados, mesmo em contadores incomuns. 48 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | 64 bits mais significativos do UUID do dono. `flags & 1` indica que há um dono mesmo se o UUID for todo zero. |
| `owner_least` | `u64` | 8 | 64 bits menos significativos do UUID do dono. |
| `base_damage` | `f64` | 16 | Dano base de flechas comuns e espectrais. |
| `grounded_ticks` | `i32` | 24 | Contador de desaparecimento de flechas e tridentes fincados. Pode ser reiniciado e não mede a idade. |
| `glow_ticks` | `i32` | 28 | Duração do brilho de uma flecha espectral em ticks. |
| `family` | `u32` | 32 | 1 flecha, 2 flecha espectral, 3 tridente, 4 objeto arremessado (inclui anzóis e foguetes), 5 bola de fogo (inclui balas). Versões posteriores podem adicionar famílias. |
| `flags` | `u32` | 36 | 1 tem dono, 2 se afastou do dono, 4 disparado, 8 fincado (flechas e tridentes), 16 crítico (só flechas). |
| `pickup` | `i32` | 40 | Coleta de flechas e tridentes. 0 nunca, 1 permitida, 2 só no criativo. |
| `pierce` | `i32` | 44 | Nível de perfuração de flechas comuns e espectrais. |

### LiveArrowEdit

Alterações selecionadas em uma flecha comum ou espectral. Os valores não selecionados são ignorados. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `base_damage` | `f64` | 0 | Valor finito de 0 a 2147483647, inclusive. |
| `fields` | `u32` | 8 | Combine 1 coleta, 2 crítico, 4 perfuração, 8 dano base e 16 duração do brilho. Selecione ao menos um campo e não ative outros bits. |
| `pickup` | `i32` | 12 | 0 nunca, 1 permitida, 2 só no criativo. |
| `critical` | `u32` | 16 | 0 desativado, 1 ativado. |
| `pierce` | `i32` | 20 | Nível de perfuração de 0 a 127. |
| `glow_ticks` | `i32` | 24 | Duração em ticks maior ou igual a zero, só para flechas espectrais. |
| `reserved` | `u32` | 28 | Deve ser zero mesmo quando outros campos são ignorados. |

### LiveConversion

Estado de um tipo de conversão de uma criatura viva. Uma contagem regressiva ativa pode ter zero ticks restantes. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `player_most` | `u64` | 0 | Metade mais significativa do UUID do jogador responsável pela cura, ou zero. |
| `player_least` | `u64` | 8 | Metade menos significativa do UUID do jogador responsável pela cura, ou zero. |
| `elapsed` | `i32` | 16 | Ticks de exposição à água, à neve fofa ou à zumbificação. Vale zero na cura e pode valer -1 depois de limpar a exposição. |
| `remaining` | `i32` | 20 | Ticks restantes da contagem regressiva, ou -1 se estiver inativa ou se for zumbificação. |
| `flags` | `u32` | 24 | Bits 1 em andamento, 2 imune à zumbificação, 4 IA desligada, 8 jogador responsável pela cura registrado, 16 em exposição. Na zumbificação, em andamento indica que a criatura atende às condições no local atual. |
| `reserved` | `u32` | 28 | Zero. |

### LiveConversionEdit

Altera os campos selecionados de um tipo de conversão. Os demais devem valer zero. 24 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `player_most` | `u64` | 0 | Metade mais significativa do UUID do jogador responsável pela cura. |
| `player_least` | `u64` | 8 | Metade menos significativa do UUID do jogador responsável pela cura. |
| `ticks` | `i32` | 16 | Ticks da contagem regressiva, -1 para parar e limpar a exposição, ou de 0 a 300 ticks decorridos para a zumbificação. |
| `fields` | `u32` | 20 | Bits 1 definir ticks, 2 atribuir ou remover o jogador responsável pela cura, 4 jogador registrado, 8 definir imunidade, 16 imune, 32 iniciar a cura em silêncio. A cura só mantém o jogador enquanto a contagem está ativa. |

### LiveMobTimer

Um temporizador de uma criatura. O significado dos ticks depende do tipo de temporizador. 8 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `ticks` | `i32` | 0 | Ticks de vida restantes de um vex, ticks que um endermite já viveu ou tempo de recarga da duplicação de um allay. |
| `flags` | `u32` | 4 | Bits 1 tem temporizador, 2 exige persistência, 4 allay pronto para se duplicar, 8 IA desativada. Um vex sem limite informa zero ticks e deixa o bit 1 desligado. |

### LiveCreeperFuse

Estado do pavio de um creeper antes do próximo tick. 24 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `elapsed` | `i32` | 0 | Ticks que o creeper já passou inflando. Uma queda pode deixar esse valor negativo se o pavio for curto. |
| `duration` | `i32` | 4 | Número de ticks até o creeper explodir. |
| `radius` | `i32` | 8 | Raio base da explosão antes de a carga dobrá-lo. |
| `direction` | `i32` | 12 | Indica se o creeper está inflando ou desinflando. |
| `flags` | `u32` | 16 | Bits 1 pavio aceso, 2 creeper carregado, 4 IA desativada. |
| `reserved` | `u32` | 20 | Zero. |

### LiveCreeperEdit

Altera o pavio do creeper na hora. Os campos omitidos devem valer zero. 16 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `elapsed` | `i32` | 0 | Ticks decorridos, de zero até a duração resultante, inclusive. |
| `duration` | `i32` | 4 | Duração do pavio, de 1 a 32767 ticks. |
| `radius` | `i32` | 8 | Raio base de 0 a 64. |
| `fields` | `u32` | 12 | Bits 1 definir tempo decorrido, 2 definir duração, 4 definir raio, 8 definir ignição, 16 pavio aceso, 32 definir carga, 64 carregado. Apagar o pavio também faz o creeper começar a desinflar. |

### LiveBeeTimers

Contadores e indicadores de uma abelha antes do próximo tick. 24 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `without_nectar` | `i32` | 0 | Ticks sem néctar desde a polinização. |
| `hive_delay` | `i32` | 4 | Ticks até a abelha poder entrar em uma colmeia. |
| `crops` | `i32` | 8 | Quantidade de plantações que a abelha fez crescer desde a polinização. |
| `since_sting` | `i32` | 12 | Ticks desde que a abelha picou. |
| `anger_ticks` | `i32` | 16 | Ticks de raiva restantes, no máximo 2147483647. |
| `flags` | `u32` | 20 | Bits 1 tem néctar, 2 já picou, 4 está girando, 8 está polinizando, 16 IA desativada. |

### LiveBeeEdit

Altera os contadores e indicadores da abelha de uma só vez. Campos não selecionados devem valer zero. 24 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `without_nectar` | `i32` | 0 | Ticks sem néctar, a partir de zero. Use zero se a abelha ficar com néctar. |
| `hive_delay` | `i32` | 4 | Espera de zero ou mais ticks antes de entrar em uma colmeia. |
| `crops` | `i32` | 8 | Quantidade de plantações igual ou superior a zero. |
| `since_sting` | `i32` | 12 | Ticks desde a picada, de 0 a 1200. |
| `anger_ticks` | `i32` | 16 | Ticks de raiva, a partir de zero. Zero encerra a raiva, e uma abelha com IA larga o alvo no tick seguinte. |
| `fields` | `u32` | 20 | Bits 1 definir ticks sem néctar, 2 definir espera para a colmeia, 4 definir plantações, 8 definir ticks desde a picada, 16 definir raiva, 32 definir néctar, 64 tem néctar, 128 definir se já picou, 256 já picou. |

### LiveRaid

Uma invasão de um mundo. 64 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `ticks` | `i64` | 0 | Há quantos ticks ela está acontecendo. |
| `id` | `i32` | 8 | O ID dela no mundo. Pode ser zero. |
| `raid_status` | `u32` | 12 | Um `LiveRaidStatus`. |
| `x` | `i32` | 16 | O x do centro. |
| `y` | `i32` | 20 | O y do centro. |
| `z` | `i32` | 24 | O z do centro. |
| `omen` | `i32` | 28 | O nível de presságio, de 0 a 5. |
| `waves` | `i32` | 32 | Quantas ondas ela tem antes da bônus. |
| `spawned` | `i32` | 36 | Quantas ondas já vieram, incluindo a bônus. |
| `raiders` | `i32` | 40 | Quantos invasores estão nela. |
| `heroes` | `i32` | 44 | Quantos jogadores `live_raid_heroes` retorna. |
| `health` | `f32` | 48 | A vida dos invasores carregados, somada. |
| `started` | `u32` | 52 | 1 depois que ela começou a gerar ondas. |
| `active` | `u32` | 56 | 1 enquanto o centro está carregado. |
| `bonus` | `u32` | 60 | 1 se ela tem uma onda bônus. |

### BlockSignals

Os sinais de redstone em um bloco. Cada campo tem 4 bits por lado, de 0 a 15: baixo nos 4 menores, depois cima, norte, sul, oeste e leste. 16 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `received` | `u32` | 0 | O que o bloco de cada lado dá a este. |
| `direct` | `u32` | 4 | A energia direta que este recebe do bloco de cada lado, como a que um repetidor dá ao bloco à frente dele. |
| `given` | `u32` | 8 | O que este bloco dá ao bloco de cada lado. |
| `dust` | `u32` | 12 | A força do pó de redstone de cada lado, 0 para qualquer outro bloco. |

### ServerPlaySettings

Configurações de jogo do servidor. Cada opção vale 1 quando ativada e 0 quando desativada. 88 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `view_distance` | `i32` | 0 | Distância de visão configurada em chunks. |
| `active_view_distance` | `i32` | 4 | Distância de visão usada pelo servidor, incluindo o raio forçado. |
| `simulation_distance` | `i32` | 8 | Distância de simulação em chunks. |
| `idle_minutes` | `i32` | 12 | Tempo limite de inatividade em minutos. |
| `pause_seconds` | `i32` | 16 | Segundos até o servidor pausar quando estiver vazio. |
| `spawn_radius` | `i32` | 20 | Raio de proteção do ponto de surgimento em blocos. |
| `max_world_size` | `i32` | 24 | Limite absoluto da borda do mundo em blocos. |
| `max_chained_updates` | `i32` | 28 | Limite de atualizações encadeadas de blocos vizinhos. |
| `entity_range_percent` | `i32` | 32 | Alcance de transmissão de entidades em porcentagem. |
| `game_mode` | `i32` | 36 | `GameMode` padrão atual. |
| `difficulty` | `i32` | 40 | Dificuldade de 0 (pacífico) a 3 (difícil). |
| `allow_flight` | `u32` | 44 | Permitir voo. |
| `force_game_mode` | `u32` | 48 | Forçar o modo de jogo padrão ao entrar. |
| `hardcore` | `u32` | 52 | Modo hardcore. |
| `generate_structures` | `u32` | 56 | Gerar estruturas. |
| `hide_online_players` | `u32` | 60 | Ocultar jogadores online nas respostas de status. |
| `accept_transfers` | `u32` | 64 | Aceitar transferências. |
| `use_allowlist` | `u32` | 68 | Usar a lista de permissões de entrada. |
| `enforce_allowlist` | `u32` | 72 | Verificar os jogadores novamente quando a lista de permissões de entrada mudar. |
| `secure_profiles` | `u32` | 76 | Valor configurado de `enforce-secure-profile`. |
| `status_replies` | `u32` | 80 | Responder a solicitações de status. |
| `log_ips` | `u32` | 84 | Registrar endereços de rede. |

### LoadedChunkCounts

Contagens dos chunks totalmente carregados de um mundo. 20 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `chunks` | `u32` | 0 | Número de chunks totalmente carregados. |
| `block_entities` | `u32` | 4 | Posições distintas de entidades de bloco, incluindo as que aguardam carregamento. |
| `pending` | `u32` | 8 | Quantas dessas posições ainda aguardam carregamento. |
| `tickers` | `u32` | 12 | Quantas têm uma função de atualização por tick vinculada. |
| `eligible` | `u32` | 16 | Quantas funções vinculadas passam pelas verificações de chunk, borda do mundo e quarentena. A função ainda pode estar em repouso. |

### MiningPreview

Como o item na mão minera um bloco. Não verifica permissão, alcance nem saque. 32 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `state` | `u32` | 0 | O estado do bloco usado no cálculo. |
| `base_speed` | `f32` | 4 | A velocidade definida pelas regras da ferramenta antes de aplicar os modificadores do jogador. |
| `speed` | `f32` | 8 | A velocidade após considerar os atributos, os efeitos e se o jogador está na água ou em contato com o chão. |
| `progress` | `f32` | 12 | O progresso da quebra em um tick no modo sobrevivência, de zero a um. É zero para blocos inquebráveis. |
| `damage_per_block` | `i32` | 16 | O custo de durabilidade definido pelo componente de ferramenta, ou -1 se ele estiver ausente. |
| `needs_tool` | `u32` | 20 | Vale um se o bloco exigir a ferramenta correta para soltar itens. |
| `correct_for_drops` | `u32` | 24 | Vale um se a primeira regra aplicável que indica se a ferramenta é adequada permitir a queda de itens. |
| `creative` | `u32` | 28 | Vale um se o componente de ferramenta permitir quebrar blocos no modo criativo. |

### LivingRecovery

Flechas, ferrões e proteção contra golpes consecutivos em uma entidade viva. Os tempos diminuem a cada tick dessa entidade. 24 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `arrows` | `i32` | 0 | O número de flechas cravadas no corpo. |
| `arrow_ticks` | `i32` | 4 | Ticks até uma flecha se soltar. Se houver flechas, zero inicia uma nova contagem regressiva. |
| `stingers` | `i32` | 8 | O número de ferrões de abelha cravados no corpo. |
| `stinger_ticks` | `i32` | 12 | Ticks até um ferrão se soltar. Se houver ferrões, zero inicia uma nova contagem regressiva. |
| `damage_cooldown` | `i32` | 16 | O tempo de recarga de dano restante em ticks. |
| `last_hurt` | `f32` | 20 | O limite de dano para um golpe consecutivo. Pode ser diferente da quantidade de vida perdida. |

### RecoveryPatch

Alterações na recuperação de uma entidade viva aplicadas em conjunto. Deixe em zero os valores não selecionados. 28 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `fields` | `u32` | 0 | Ative os bits 1 para as flechas, 2 para o tempo das flechas, 4 para os ferrões, 8 para o tempo dos ferrões, 16 para a recarga de dano e 32 para o limite dos golpes consecutivos. Selecione pelo menos um campo. |
| `arrows` | `i32` | 4 | O novo número de flechas, de 0 a 30. Alterar apenas a quantidade preserva o temporizador. |
| `arrow_ticks` | `i32` | 8 | O novo temporizador das flechas em ticks, maior ou igual a zero. |
| `stingers` | `i32` | 12 | O novo número de ferrões, de 0 a 30. Alterar apenas a quantidade preserva o temporizador. |
| `stinger_ticks` | `i32` | 16 | O novo temporizador dos ferrões em ticks, maior ou igual a zero. |
| `damage_cooldown` | `i32` | 20 | O novo tempo de recarga de dano em ticks, maior ou igual a zero. |
| `last_hurt` | `f32` | 24 | O novo limite, finito e não negativo. |

### HitSource

As regras e a posição da fonte de dano do golpe que gerou este evento. 32 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | A coordenada X, ou zero se a posição da fonte não estiver visível. |
| `y` | `f64` | 8 | A coordenada Y, ou zero se a posição da fonte não estiver visível. |
| `z` | `f64` | 16 | A coordenada Z, ou zero se a posição da fonte não estiver visível. |
| `flags` | `u32` | 24 | Os dez bits menos significativos seguem `DamageSource`. O bit 1024 indica uma posição explícita. O bit 2048 indica que a entidade direta difere da que causou o dano. |
| `exhaustion` | `f32` | 28 | A exaustão de fome desse tipo de dano antes de aplicar as regras do jogador. |

### FishingHook

Um anzol de pesca como está agora. Os contadores são em ticks e vêm como o anzol os tem, então um que não está correndo pode ser zero ou negativo. 88 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | Os 64 bits altos do UUID do pescador, que permanece mesmo na ausência dele. `flags & 1` indica que o UUID está presente, mesmo que seja só zeros. |
| `owner_least` | `u64` | 8 | Os 64 bits baixos do UUID do pescador. |
| `caught` | `u64` | 16 | O handle da entidade presa no anzol, ou 0. Com `flags & 2` ativo, 0 significa que ela está em outra região ou não existe mais. O anzol solta o que não existe mais no próximo tick. |
| `state` | `u32` | 24 | O que o anzol está fazendo, um `FishingHookState`. |
| `timer` | `u32` | 28 | A contagem em andamento, um `FishingHookTimer`. |
| `wait` | `i32` | 32 | Ticks até um peixe começar a se aproximar. |
| `approach` | `i32` | 36 | Ticks até o peixe que se aproxima morder. |
| `bite` | `i32` | 40 | Ticks até o peixe escapar. |
| `out_of_water` | `i32` | 44 | Ticks que o anzol que boia passou há pouco fora da água, até 10. Cada tick de volta na água desconta um. |
| `luck` | `i32` | 48 | O bônus de sorte da vara ao ser lançada. |
| `lure` | `i32` | 52 | Ticks que a vara desconta de cada espera, como estava ao ser lançada. |
| `fish_angle` | `f32` | 56 | Onde está um peixe que se aproxima, em graus que podem passar de 360 nos dois sentidos. Ele está a `approach / 10` blocos do anzol, vezes o seno em X e o cosseno em Z. |
| `flags` | `u32` | 60 | Bits: 1 UUID do pescador presente, 2 uma entidade no anzol, 4 uma fisgada, como os clientes a veem, 8 água aberta, 16 a Isca encurta as esperas, 32 a chuva acelera um peixe, 64 um teto o atrasa. O jogo só testa a água enquanto um peixe se aproxima ou morde. Se o teste falhar, o bit 8 fica desligado até esse peixe ir embora. |
| `wait_min` | `i32` | 64 | A próxima espera mais curta possível, em ticks antes de descontar `lure`. O valor do jogo é 100. |
| `wait_max` | `i32` | 68 | A próxima espera mais longa possível. O valor do jogo é 600. |
| `approach_min` | `i32` | 72 | A próxima aproximação mais curta possível, em ticks. O valor do jogo é 20. |
| `approach_max` | `i32` | 76 | A próxima aproximação mais longa possível. O valor do jogo é 80. |
| `angle_min` | `f32` | 80 | O primeiro ângulo de onde o próximo peixe pode partir, em graus como em `fish_angle`. O valor do jogo é 0. |
| `angle_max` | `f32` | 84 | O último ângulo de onde o próximo peixe pode partir. O valor do jogo é 360. |

### LiveHookEdit

Escolhe de onde um lançamento sorteia as esperas e aproximações posteriores. Os campos não selecionados precisam ser zero. 28 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `wait_min` | `i32` | 0 | A espera mais curta em ticks antes de descontar a Isca, no mínimo 1. |
| `wait_max` | `i32` | 4 | A espera mais longa, no mínimo `wait_min`. Se a Isca encurta as esperas, precisa ser maior que o `lure` da vara. |
| `approach_min` | `i32` | 8 | A aproximação mais curta em ticks, no mínimo 1. |
| `approach_max` | `i32` | 12 | A aproximação mais longa, de `approach_min` a 80. |
| `angle_min` | `f32` | 16 | O primeiro ângulo de onde um peixe pode partir, em graus, no mínimo -360. 0 é o sul e 90 é o leste. |
| `angle_max` | `f32` | 20 | O último ângulo de onde um peixe pode partir, de `angle_min` a 360. |
| `fields` | `u32` | 24 | Bits 1 definir as esperas, 2 definir as aproximações, 4 definir os ângulos, 8 definir a Isca, 16 a Isca encurta as esperas, 32 definir a chuva, 64 a chuva acelera um peixe, 128 definir o céu, 256 um teto atrasa um peixe. |

### PlayerCounters

O que o servidor conta de um jogador. 40 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `idle_ms` | `i64` | 0 | Milissegundos desde que o jogador fez algo pela última vez, como `player-idle-timeout` conta. |
| `attack_ticks` | `i32` | 8 | Ticks desde que a força do ataque recomeçou. |
| `attack_period` | `f32` | 12 | Ticks até um ataque completo na velocidade de ataque atual. Infinito com velocidade 0. |
| `experience_cooldown` | `i32` | 16 | Ticks até poder pegar outro orbe de experiência. Um valor negativo impede a coleta até ser mudado. Volta a 0 ao renascer, ao entrar e depois de um hot restart. |
| `exhaustion` | `f32` | 20 | Exaustão da fome. Acima de 4, o próximo tick tira 4 e gasta um ponto de saturação, ou de alimento quando ela acabar. |
| `food_timer` | `i32` | 24 | Ticks contados até a próxima vez que a comida cure ou a fome cause dano. Somente leitura. |
| `warning_level` | `i32` | 28 | Avisos de emissores de sculk, de 0 a 4. |
| `since_warning` | `i32` | 32 | Ticks desde o último aviso. Em 12000 o nível cai 1 e a contagem recomeça. |
| `warning_cooldown` | `i32` | 36 | Ticks até um emissor poder avisar o jogador de novo. |

### PlayerCountersEdit

Muda vários contadores de um jogador de uma vez. Campos não selecionados devem ser zero. 24 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `experience_cooldown` | `i32` | 0 | Ticks até poder pegar outro orbe de experiência. Um valor negativo impede a coleta até ser mudado. Volta a 0 ao renascer, ao entrar e depois de um hot restart. |
| `exhaustion` | `f32` | 4 | Exaustão da fome, de 0 a 40. |
| `warning_level` | `i32` | 8 | Avisos de emissores, de 0 a 4. |
| `since_warning` | `i32` | 12 | Ticks desde o último aviso, 0 ou mais. |
| `warning_cooldown` | `i32` | 16 | Ticks até um emissor poder avisar o jogador de novo, 0 ou mais. |
| `fields` | `u32` | 20 | Bits 1 recomeça o ataque, 2 conta como ativo agora, 4 define a espera de experiência, 8 define a exaustão, 16 define o nível de aviso, 32 define os ticks desde o aviso, 64 define a espera de avisos, 128 depois avisa como um emissor, exceto durante a espera. |

### FoodRates

Com que frequência a comida cura um jogador e a fome causa dano a ele, em ticks. 12 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `saturated_heal_period` | `i32` | 0 | Ticks entre curas com 20 de alimento enquanto houver saturação. Pelo menos 1, normalmente 10. |
| `heal_period` | `i32` | 4 | Ticks entre as outras curas, que exigem 18 de alimento ou mais. Pelo menos 1, normalmente 80. |
| `starve_period` | `i32` | 8 | Ticks entre danos com 0 de alimento. Pelo menos 1, normalmente 80. Um dano menos de 10 ticks depois do último não faz nada. |

### MobNavigation

Como um mob encontra e segue as rotas dele. 24 bytes, com alinhamento de 8.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bits: 1 pode flutuar, 2 pode abrir portas, 4 pode passar por portas abertas, 8 está em uma rota. |
| `way` | `u32` | 4 | Como ele se desloca: 0 anda, 1 anda e escala, 2 anda e nada, 3 voa, 4 nada. |
| `most_nodes` | `i32` | 8 | O máximo de nós que uma busca visita. |
| `length` | `f32` | 12 | Até onde uma rota pode ir, em blocos. |
| `speed` | `f64` | 16 | O multiplicador de velocidade com que ele seguiu uma rota pela última vez. 1 é a velocidade normal ao caminhar. |

### MobBehavior

Como um mob se comporta por conta própria. 16 bytes, com alinhamento de 4.

| Campo | Tipo | Deslocamento | Significado |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bits: 1 age por conta própria, a menos que tenha `NoAI`, 2 está sob uma luz do dia que poria fogo nele se ele queimasse, 4 some no pacífico. |
| `peaceful` | `u32` | 4 | O que um plugin escolheu para ele no pacífico: 0 nada, então o tipo dele decide, 1 ele some, 2 ele fica. |
| `head_turn` | `f32` | 8 | Quantos graus a cabeça dele vira por tick quando olha para algo. |
| `head_tilt` | `f32` | 12 | Quantos graus ele olha para cima ou para baixo no máximo. |
