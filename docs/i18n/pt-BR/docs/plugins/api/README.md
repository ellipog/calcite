---
title: Referência de calcite_v1
description: Como funciona a API de plugins do Calcite, com a convenção de chamada, versões, capacidades e status, e uma página para cada grupo de funções.
---

# Referência de calcite_v1

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Versão 1.193, a partir de [`plugins/api/v1/calcite_v1.toml`](../../../../../../plugins/api/v1/calcite_v1.toml). O projeto está em [`docs/plugins/DESIGN.md`](../../../../../plugins/DESIGN.md) (D2274).

A ABI estável e plana entre o Calcite e seus plugins. Plugins nativos usam a tabela do host recebida em `calcite_v1_bind`; plugins WASM importam as mesmas funções do módulo `calcite_v1`. Os argumentos são valores simples de C e WASM: inteiros, valores de ponto flutuante, identificadores de 64 bits, um token de contexto e pares de ponteiro e comprimento na memória do próprio plugin.

## Convenção de chamada {#calling-convention}

- Toda função recebe primeiro o token de contexto e retorna um `i32`. Um valor negativo é um [status](#statuses). Zero ou mais indica sucesso: 0, uma contagem, um booleano ou o comprimento do resultado em bytes, conforme a função.
- Um `bool` é um `u32` de valor 0 ou 1, um enum é um `u32`, e identificadores e tokens de contexto são `u64`.
- Um argumento `str`, `bytes` ou de layout é um ponteiro e um comprimento na memória do plugin. Um `str` usa UTF-8. Um layout contém os bytes little-endian do registro e `layouts:` concatena vários registros.
- Um resultado escalar é escrito no ponteiro de saída passado por último. Um resultado `str`, `bytes` ou de layout é escrito no buffer passado por último como ponteiro e capacidade. A função retorna o comprimento total. Se exceder a capacidade, não escreve nada e o host guarda os bytes até o fim da invocação. Quem chamou aumenta o buffer e lê com `take_result` sem repetir a chamada. O SDK faz isso automaticamente.
- Plugins nativos chamam pela tabela `CalciteHostV1` entregue a `calcite_v1_bind`. Seus slots seguem a ordem dos IDs das funções e recebem primeiro o ponteiro `host` da tabela. Plugins WASM importam cada função de `calcite_v1` pelo nome. O módulo `calcite.abi` do SDK chama `calcite_v1_<name>` nos dois casos: a camada nativa define as funções sobre a tabela; em `wasm32`, são as importações.
- O host só chama o plugin por suas [exportações](#exports). O plugin obtém a entrada com `invocation_input`, então o host não escreve na memória dele sem solicitação.
- As mesmas verificações valem para plugins nativos e WASM: o token coincide com o emitido para uma invocação ativa, o escopo é aceito pela função, a fase é de carregamento se exigida, o recurso está disponível e a capacidade necessária foi concedida.

## Versionamento {#versioning}

- Um plugin compilado para a versão principal N carrega em qualquer host da mesma versão principal (D35). O host lê primeiro `calcite_v1_plugin_abi` e recusa outras versões principais com uma mensagem clara.
- Uma versão secundária só acrescenta funções, eventos, provedores, valores de enum, status, recursos e capacidades. Cada item indica a versão que o acrescentou. Os IDs das funções são consecutivos e nunca são reutilizados.
- O plugin verifica `has_feature` antes de depender de qualquer recurso além de `core`. Uma função de uma versão secundária mais nova retorna `unsupported` num host antigo: a camada nativa verifica `fn_count`, `struct_size` e se os ponteiros dos slots não são NULL. O host vincula uma importação WASM desconhecida a uma função auxiliar que retorna esse status.
- Funções marcadas como vinculadas ao protocolo leem ou gravam pacotes brutos. O plugin que as usa declara seu intervalo de `protocol` em `plugin.toml`. Se o protocolo do servidor estiver fora do intervalo, o host não o carrega e `/upgrade` não prossegue por padrão. As demais toleram mudanças de versão: os IDs são resolvidos pelo nome no carregamento, nunca fixados no plugin.

## Páginas {#pages}

| Página | Conteúdo |
| --- | --- |
| [Núcleo](core.md) | Versão da ABI, recursos, capacidades, erros, logs e entrada e saída da invocação atual. |
| [Servidor, tempo e números aleatórios](server.md) | Tempo de jogo, hora real do tick, diretório de jogadores, transmissões e fluxos aleatórios determinísticos do plugin (D44). |
| [IDs com namespace](id.md) | Os IDs com namespace são resolvidos para identificadores de execução durante o carregamento. Assim, os plugins compilados não embutem os IDs numéricos do jogo vanilla e continuam funcionando quando o Minecraft é atualizado, sem recompilação. |
| [Texto](text.md) | Os componentes de texto atravessam a ABI em NBT, o mesmo formato que o protocolo usa. |
| [Jogadores](player.md) | Jogadores acessíveis por identificador: nomes, localizações, mensagens, teletransportes, modos de jogo e conexões. |
| [Entidades](entity.md) | Entidades acessíveis por identificador e instantâneos de entidades em lote. |
| [Mundos](world.md) | Mundos, mapas de altura, sons, partículas e mundos criados em tempo de execução. |
| [Blocos e chunks](block.md) | Estados de bloco individuais, em caixas e em seções de chunk, e NBT de entidades de bloco. |
| [Inventários e itens](inventory.md) | Inventários acessíveis por identificador, contêineres virtuais e pilhas de itens em NBT. |
| [Funções de eventos](event.md) | Assinatura de eventos, alteração e cancelamento do evento atual e eventos definidos por plugins. |
| [Comandos](command.md) | Árvores de comandos do Brigadier registradas no carregamento, respostas aos emissores e comandos do console. |
| [Permissões](permission.md) | Nós de permissão com valores padrão por nível de operador e verificação de permissões. |
| [Dados persistentes e de sessão](data.md) | Registros NBT mantidos pelo host por jogador, entidade, chunk, mundo ou instância global, salvos junto do mundo e no diário de resgate (D36). |
| [Configuração](config.md) | O arquivo `config.toml` do plugin. |
| [Tarefas](task.md) | Tarefas agendadas e recorrentes que acompanham o dono entre regiões. |
| [Mensagens](message.md) | Mensagens entre instâncias do mesmo plugin e para outros plugins, entregues na barreira em ordem fixa (D16, D50). |
| [Serviços](service.md) | Serviços tipados que um plugin exporta e outros chamam, sejam eles nativos ou WASM. |
| [Registros personalizados](registry.md) | Os plugins registram suas entradas ao carregar. Os novos IDs ficam no fim dos registros sincronizados. Consulte as regras de recarga em `registry_register` e `recipe_register`. |
| [Funções de provedores](provider.md) | Reivindicação de sistemas de jogo para envolvê-los ou substituí-los e chamada ao próximo provedor ou ao jogo base. |
| [Geração de mundos](worldgen.md) | Seções, mapas de altura, entidades e entidades de bloco de uma etapa do chunk em um contexto de geração. |
| [Objetos virtuais](virtual.md) | Objetos representados apenas por pacotes e exibidos a jogadores selecionados. |
| [E/S assíncrona](async.md) | E/S fora do tick. As conclusões entram no tick como entradas registradas, então `--replay` as reproduz sem depender do ambiente externo (D21). |
| [Protocolo e conexões](net.md) | Pacotes brutos, handshake, canais de payload personalizado, tarefas de configuração, remapeamento de registros e decisões de login. As funções de pacotes brutos são vinculadas à versão do protocolo. |
| [RPC de gerenciamento](rpc.md) | Métodos que um plugin adiciona à API JSON-RPC do servidor de gerenciamento para os clientes desse servidor chamarem. |
| [Pacotes de recursos](resource_pack.md) | Pacotes que um plugin publica com o servidor em execução e o endereço de onde um jogador baixa cada um. |
| [Instância live](live.md) | O que a instância live de um plugin chama. Cada função age na hora e vê o que as anteriores fizeram. As posições podem estar em qualquer chunk carregado de qualquer mundo. Quando uma delas recebe ou dá uma pilha, é o ID em tempo de execução do seu item como `u32` little-endian, sua quantidade como `i32` little-endian e, se houver, seu patch de componentes como composto NBT binário sem nome, um removido como `!` e seu ID; nenhum byte é uma pilha vazia. Um componente que não pode ser codificado fica de fora de uma pilha dada, e um item que não está registrado a torna vazia. Uma posição além de 30.000.000 blocos em x ou z, ou 20.000.000 em y, e NBT com mais de 496 níveis são `bad_argument`. O que outro plugin protege contra plugins com `world_guards_set` dá `conflict`, ou false quando a função diz se algo mudou. As entidades e os blocos do próprio plugin que estão ali podem ser alterados, mas não se podem pôr novos. |
| [Pasta de dados](data_folder.md) | Uma pasta em `plugins/`, lida e gravada na hora. Os caminhos são relativos a ela, com `/` entre os nomes. Se `data_folder` for uma lista em `plugin.toml`, um caminho começa com o nome da pasta. Uma chamada que falha retorna `not_found` quando o arquivo ou uma pasta do caminho não existe, `denied` para um caminho fora da pasta ou recusado pelo sistema, `budget_exceeded` acima dos limites de chamadas e bytes, e `io_error` para o resto. Depois, `last_error` diz o motivo em palavras. O tempo gasto nessas chamadas não conta para os orçamentos do plugin. |
| [Bancos de dados na pasta de dados](database.md) | Bancos de dados SQLite na pasta de dados do plugin, usados uma chamada por vez, como a própria interface do SQLite. Servem para código que traz seu próprio driver de banco de dados, como um plugin convertido de Java. `async_sql` é mais simples e não segura o tick. O SQL não alcança nenhum arquivo fora da pasta: um `ATTACH` que `database_run` recebe sozinho aceita um caminho nela, e qualquer outro, assim como `VACUUM INTO`, só um banco na memória. Cada chamada retorna uma resposta que começa com 33 bytes em little-endian: o código de resultado do SQLite (`i32`), indicadores (`u8`: 1 para uma transação aberta, 2 quando a chamada falhou porque o SQLite teria esperado por uma trava, que outra conexão do plugin pode ter, 4 para uma chamada que continua fora do tick), `changes()`, `total_changes()` e o ID da última linha inserida (`i64` cada), e o tamanho do que o SQLite diz de um erro (`u32`), que fica no fim da resposta. Um erro do SQLite também é uma resposta assim. Uma chamada que falha retorna `bad_handle` para um banco ou uma instrução que não existe, `denied` para um caminho fora da pasta, e `budget_exceeded` acima dos limites da pasta de dados. O tempo gasto nessas chamadas não conta para os orçamentos do plugin. |
| [Páginas web](web.md) | Caminhos na própria porta do servidor cujas solicitações vão para um programa desta máquina, e o endereço em que o navegador de um jogador os encontra. |
| [Eventos](events.md) | Todos os eventos, seus escopos e campos. |
| [Provedores](providers.md) | Todos os sistemas de jogo substituíveis e suas operações. |
| [Tipos](types.md) | Enums e layouts de registros em lote. |

## Status {#statuses}

| Status | Código | Significado |
| --- | --- | --- |
| `ok` | 0 | A chamada teve sucesso. |
| `bad_argument` | -1 | Um argumento está fora do intervalo, o valor de enum não está definido ou o ponteiro e o comprimento não cabem na memória do plugin. |
| `bad_handle` | -2 | Um identificador é nulo onde se exige um, ou é do tipo incorreto. |
| `stale_handle` | -3 | A geração do identificador não corresponde à do slot: o jogador saiu, a entidade foi removida ou a tarefa terminou. |
| `unsupported` | -4 | Este host não oferece a função ou seu recurso, ou a função foi adicionada numa versão secundária mais recente. Verifique antes com `has_feature`. |
| `wrong_scope` | -5 | Não se pode chamar a função a partir do escopo deste token de contexto, por exemplo uma função de região numa thread de geração de mundo. |
| `wrong_phase` | -6 | A função não é válida neste momento: só vale durante o carregamento do plugin, antes do mundo, e a carga já terminou; ou altera algo numa chamada somente leitura, como `sense` de `mob_ai`; ou tenta delegar fora da chamada do provedor ou pela segunda vez na mesma chamada. |
| `missing_capability` | -7 | O plugin não recebeu a capacidade exigida pela função. |
| `stale_context` | -8 | O token não corresponde a uma invocação ativa ou pertence a uma que terminou e cujas visões já expiraram. |
| `not_found` | -9 | O item indicado pelo nome não existe: um ID, mundo, jogador, serviço ou registro armazenado. |
| `denied` | -10 | O host recusou o pedido, por exemplo porque outro plugin cancelou o teletransporte ou falta uma permissão ao jogador. |
| `out_of_region` | -11 | A posição ou entidade está fora dos chunks da região que fez a chamada. Use uma mensagem para alcançá-la. |
| `conflict` | -12 | Outro plugin já ocupa o nome, o ID ou o alvo do provedor exclusivo. |
| `bad_utf8` | -13 | Um argumento de string não é UTF-8 válido. |
| `bad_layout` | -14 | O comprimento do buffer em lote não corresponde ao layout ou não é possível decodificar os bytes NBT. |
| `budget_exceeded` | -15 | O plugin excedeu seu orçamento de tick ou de geração de mundo, e o host interrompeu a invocação. Uma chamada para o contêiner ou o armazenamento de outro plugin também dá isso quando o tempo do tick para isso acabou: o outro plugin não foi consultado, e quem chama continua. |
| `protocol_mismatch` | -16 | Uma chamada vinculada ao protocolo não corresponde à versão do servidor ou ao intervalo de `protocol` declarado pelo plugin. |
| `io_error` | -17 | Uma operação assíncrona falhou fora do plugin: na rede, no disco ou no banco de dados. |
| `pending` | -18 | Uma operação assíncrona ainda não terminou. |
| `internal` | -19 | O host falhou de uma forma que o plugin não pode corrigir. O host registra os detalhes. |
| `service_failed` | -20 | O serviço alcançado por `service_call` ou o provedor alcançado por `provider_call_next` entrou em pânico, causou um trap, excedeu o próprio orçamento ou respondeu com mais de 1 MiB. Nada do que fez tem efeito. Também quando falhou o plugin cujo contêiner ou armazenamento foi consultado, que pode ter alterado algo antes. |

## Escopos {#scopes}

| Escopo | Valor do token | Tipo no SDK | Conteúdo |
| --- | --- | --- | --- |
| `region` | 1 | `RegionCtx` | O tick de uma região: eventos, comandos de jogadores, tarefas sobre jogadores, entidades e chunks, e mensagens a uma posição. As visões da região valem até o retorno do manipulador (D16, D50). |
| `global` | 2 | `GlobalCtx` | A fase global em uma única thread: carregamento e descarregamento, temporizadores `@every`, mensagens à instância global e comandos do console. Só alcança regiões por mensagens. |
| `worldgen` | 3 | `WorldgenCtx` | Uma thread de chunks: uma etapa de geração ou chamada de armazenamento. Não mantém estado e deriva a semente da do mundo, do plugin, do chunk e da etapa, então as chamadas podem rodar em qualquer ordem e em paralelo. |
| `net` | 4 | `NetCtx` | Processamento de rede de uma conexão: consultas de estado, login, configuração, pacotes brutos e payloads personalizados, antes ou fora do tick da região. |
| `storage` | 5 | `StorageCtx` | Thread de armazenamento de uma instância de provedor vinculada. Seu identificador de armazenamento não é válido em outras chamadas. |
| `server` | 6 | `ServerCtx` | O servidor inteiro, em uma única thread enquanto nenhuma região é processada: cada evento, comando, tarefa, mensagem e resultado assíncrono de um plugin com `whole_world`, no lugar do escopo de região ou global. Qualquer jogador online, bloco e entidade, de qualquer região e mundo, conta como se estivesse nesta região. As mudanças de uma chamada aparecem em suas leituras seguintes e são aplicadas quando ela retorna, se tiver sucesso. Carregamento, descarregamento, provedores e serviços mantêm seus escopos habituais. Desde 1.20. |
| `live` | 7 | `LiveCtx` | A instância live do plugin, na thread do servidor, entre os passos do próprio servidor: um `LiveCall`, ou um callback do plugin. O que ela altera no mundo muda na hora. Precisa da capacidade `live`. |

## Tokens de contexto {#context-tokens}

O token de contexto é um `u64` emitido pelo host a cada invocação: o slot nos bits 0 a 31, seu número de série nos bits 32 a 55, o escopo (1 região, 2 global, 3 geração de mundo, 4 rede, 5 armazenamento, 6 servidor, 7 live) nos bits 56 a 59 e os sinalizadores nos bits 60 a 63, sendo o bit 60 a marca da fase de carregamento. Toda função o recebe primeiro. Um token diferente daquele emitido para uma invocação ativa resulta em `stale_context`.

## Identificadores {#handles}

Um identificador é um `u64`: o índice do slot nos bits 0 a 31, sua geração nos bits 32 a 55 e o tipo de identificador nos bits 56 a 63. Zero é o identificador nulo. Se a geração já não corresponder à do slot, retorna `stale_handle`. Para `registry_entry`, o índice é o ID numérico da entrada em tempo de execução em seu registro, que buffers em lote carregam como `u32`, exceto durante a descoberta de pacotes. Nesse caso, uma entrada personalizada em um registro baseado em pacotes tem o bit 31 do índice ativo. Seu identificador continua válido para `id_name`; resolva o nome novamente após carregar para obter o ID numérico.

| Tipo | Código | Pode ser guardado | Significado |
| --- | --- | --- | --- |
| `player` | 1 | sim | Um jogador conectado ou conhecido. |
| `entity` | 2 | sim | Uma entidade em um chunk carregado. |
| `world` | 3 | sim | Um mundo carregado (uma dimensão). |
| `chunk` | 4 | sim | Uma coluna de chunk, para dados e tarefas de chunk. |
| `inventory` | 5 | não | O inventário de um contêiner ou jogador, ou um contêiner virtual. |
| `registry_entry` | 6 | sim | Uma entrada válida nesta execução do servidor. O índice é o ID em tempo de execução, a menos que o bit 31 esteja ativo durante a descoberta de pacotes. Resolva o nome após carregar para obter o ID final. |
| `task` | 7 | sim | Uma tarefa agendada. |
| `scratch` | 8 | não | Um buffer temporário do host com um resultado grande. Leia em partes a partir de um deslocamento com `scratch_read` e libere com `scratch_free` ou ao fim da invocação. |
| `connection` | 9 | não | Uma conexão de cliente a partir do handshake. Em uma chamada de rede, `0x0900000000000000` (tipo 9, geração e slot zero) identifica a conexão atual. Chamadas de região e globais exigem um identificador ativo. |
| `config_task` | 10 | sim | Uma tarefa de configuração registrada pelo plugin. |
| `virtual_object` | 11 | sim | Um objeto exibido apenas por pacotes aos jogadores escolhidos. |
| `async_op` | 12 | sim | Uma operação de E/S assíncrona em curso ou concluída. |
| `service` | 13 | sim | Um serviço que um plugin exporta para outros. |
| `subscription` | 14 | sim | Uma inscrição em eventos ou pacotes. |
| `provider` | 15 | sim | Uma reivindicação de um sistema de jogo. |
| `command` | 16 | sim | Um comando registrado. |
| `rpc_method` | 17 | sim | Um método registrado na API JSON-RPC do servidor de gerenciamento. |
| `filter` | 18 | não | Quais entidades um plugin quer, criado durante o carregamento. |

## Recursos {#features}

| Recurso | Bit | Desde | Conteúdo |
| --- | --- | --- | --- |
| `core` | 0 | 1.0 | Logs, tempo, IDs, texto, jogadores, entidades, mundos, blocos, inventários, eventos, comandos, permissões, dados, configuração, tarefas e mensagens. Todo host oferece esse recurso. |
| `worldgen` | 1 | 1.0 | Provedores de geração de mundo e funções que leem e gravam seções de uma etapa do chunk. |
| `dynamic_worlds` | 2 | 1.0 | Cria e descarrega mundos em tempo de execução, com geradores e armazenamento de chunks personalizados. |
| `custom_registries` | 3 | 1.0 | Registra blocos, estados de bloco, itens, componentes de dados, entidades, entidades de bloco, fluidos, menus, receitas, partículas e sons personalizados antes do carregamento do mundo. |
| `providers` | 4 | 1.0 | Reivindica sistemas de jogo substituíveis: IA de criaturas, busca de caminhos, geração, combate, física, regras de blocos, saque, receitas, trocas, armazenamento de chunks, autenticação, permissões e visões por jogador. |
| `virtual` | 5 | 1.0 | Objetos exibidos apenas por pacotes aos jogadores escolhidos: blocos e entidades virtuais, hologramas, barras de chefe, placares laterais, equipes, entradas da lista da tecla Tab, câmeras e bordas do mundo individuais. Os demais tipos retornam `unsupported`. |
| `async_io` | 6 | 1.0 | HTTP fora do tick, arquivos na pasta do plugin, um banco de dados SQLite por plugin e sockets. Os resultados entram no tick como entradas registradas (D21). |
| `raw_packets` | 7 | 1.0 | Acesso a pacotes brutos e ao handshake vinculado à versão do protocolo. O plugin que usa o recurso declara seu intervalo de `protocol` em `plugin.toml`. |
| `modded_clients` | 8 | 1.0 | Tarefas de configuração, canais de payload personalizado e remapeamento de registros por conexão para portar mods de cliente para o servidor. |
| `services` | 9 | 1.0 | Serviços que um plugin exporta e outros chamam, entre plugins nativos e WASM. |
| `plugin_events` | 10 | 1.0 | Eventos que um plugin define e dispara e que outros plugins assinam. Disponível para plugins nativos e WebAssembly, mas não para os de outros ambientes de execução. |
| `management_rpc` | 11 | 1.0 | Métodos que um plugin adiciona à API JSON-RPC do servidor de gerenciamento. |
| `resource_packs` | 12 | 1.8 | Pacotes de recursos que um plugin publica com o servidor em execução e que os jogadores baixam pela própria porta do servidor ou pelo endereço do operador. |
| `live` | 14 | 1.22 | Uma instância live: memória que dura entre as chamadas do plugin, exceto as de geração do mundo e as de pacotes brutos, e funções que leem e alteram o mundo na hora. Só para plugins nativos. |
| `feature_types` | 15 | 1.22 | Tipos de característica do plugin que os pacotes de dados podem usar na geração do mundo. Uma biblioteca nativa pré-compilada também a tem. |
| `storage_jobs` | 17 | 1.44 | Tarefas para um provedor de `storage_claim`: o servidor informa quais registros vai ler em breve, executa em outras threads o trabalho que ele distribui e pede manutenção enquanto nada mais é pedido. O guia de provedores de armazenamento descreve as operações. |
| `data_folder` | 13 | 1.20 | Uma pasta em `plugins/` que um plugin lê e grava na hora, como a que ele tinha quando era um plugin Java. |
| `web` | 16 | 1.28 | Páginas web na própria porta do servidor, ou em uma que o operador configurar, respondidas por um programa desta máquina. Um servidor com `plugin-web=false` não tem este recurso. |
| `complete_worldgen` | 18 | 1.132 | Apenas --render-generator e --check-generator com um único plugin oferecem esta etapa. Ela não está disponível no servidor. |

## Capacidades {#capabilities}

O plugin pede capacidades em `plugin.toml`. Por padrão recebe as que o administrador não negar em `plugins/capabilities.toml`, exceto `ore_settings`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` e `pause_hold`, que sempre exigem uma concessão explícita nesse arquivo. Com `require-trusted-plugins=true`, as concedidas a pedido não exigem mais nada. Para as demais, conceda a capacidade nesse arquivo ou, se a capacidade permitir, inclua o plugin em `trusted-plugins` (D15, D2514).

| Capacidade | Bit | Concedida mediante solicitação | Permite |
| --- | --- | --- | --- |
| `events` | 0 | sim | Inscreve-se em eventos e altera seus resultados. |
| `commands` | 1 | sim | Registra comandos e responde a quem os envia. |
| `world_write` | 2 | sim | Altera blocos, entidades de bloco, entidades e inventários. |
| `player_admin` | 3 | sim | Expulsa e transfere jogadores, altera seu modo de jogo ou suas habilidades e dá permissões a eles, inclusive as de todos os comandos do Minecraft, como `/op`. Com `require-trusted-plugins=true`, um nó de um comando do Minecraft, ou `minecraft.commandblock`, definido como true só conta se vier de um plugin que também tenha `session_op`. |
| `persistence` | 4 | sim | Armazena dados persistentes e de sessão ao lado do mundo (D36). |
| `messaging` | 5 | sim | Envia mensagens a outros plugins, define eventos de plugin e exporta e chama serviços. |
| `virtual` | 6 | sim | Mostra aos jogadores objetos que só existem em pacotes e contêineres virtuais. |
| `files` | 7 | sim | Lê e grava arquivos na pasta do próprio plugin. |
| `sqlite` | 8 | sim | Usa o banco de dados SQLite do próprio plugin. |
| `registries` | 9 | não | Registra conteúdo personalizado, o que altera os mundos salvos e o que os clientes precisam conhecer, e adiciona um datapack que muda os dados do jogo enquanto o plugin estiver carregado. |
| `providers` | 10 | não | Encapsula ou substitui um sistema de jogo. Com `require-trusted-plugins=true`, o sim de um provedor de permissões a um comando do Minecraft só conta se o plugin também tiver `session_op`, e o não sempre conta. |
| `dynamic_worlds` | 11 | não | Cria e descarrega mundos. |
| `console` | 12 | não | Executa comandos como o console, e coloca funções, estruturas e geração de mundos, que podem executar comandos, em um datapack criado pelo plugin. |
| `net_http` | 13 | não | Envia requisições HTTP e HTTPS a outros hosts. |
| `sockets` | 14 | não | Abre conexões TCP, UDP e WebSocket. |
| `raw_packets` | 15 | não | Lê, altera e cancela os pacotes brutos enviados e recebidos pelos clientes, envia pacotes brutos e altera os handshakes. |
| `auth` | 16 | não | Decide o login como provedor de autenticação, ou deixa um jogador entrar com outro nome ou UUID. |
| `modded_clients` | 17 | não | Registra canais de payload personalizado e tarefas de configuração, envia payloads personalizados, remapeia IDs de registros por conexão, registra itens sem `base` que só clientes com mods exibem, registra blocos que aparecem de outra forma para clientes vanilla e registra entidades cujas dimensões diferem das do seu `template` vanilla. |
| `session_op` | 18 | não | Sobrescreve os níveis de operador dos jogadores conectados até a desconexão. Um plugin também precisa dela para dar aos jogadores os comandos do Minecraft com `player_set_permissions` onde `require-trusted-plugins=true`. Com `require-trusted-plugins=true`, requer concessão explícita, mesmo para plugins confiáveis. Nesse caso, um provedor de permissões também precisa dela para que seu sim a um comando do Minecraft conte. |
| `management_rpc` | 19 | não | Registra métodos na API JSON-RPC do servidor de gerenciamento. Os clientes os chamam com o segredo de gerenciamento. |
| `moderation` | 20 | não | Lê, cria e remove condicionalmente banimentos de jogadores. |
| `mine_as_player` | 21 | não | Solicita outras ações de mineração no modo sobrevivência depois que o jogador minera um bloco. Com `require-trusted-plugins=true`, requer concessão explícita, mesmo para plugins confiáveis. |
| `protect_mining` | 22 | não | Veta a mineração antes da remoção do bloco. Com `require-trusted-plugins=true`, requer concessão explícita, mesmo para plugins confiáveis. |
| `action_audit` | 23 | não | Consultar os dados das entidades de bloco e dos inventários nos registros de ações e vetar a mineração antes da simulação. Com `require-trusted-plugins=true`, requer concessão explícita, mesmo para plugins confiáveis. |
| `udp_listen` | 24 | não | Escutar datagramas UDP ao vivo e responder a remetentes recentes. Com `require-trusted-plugins=true`, requer concessão explícita, mesmo para plugins confiáveis. |
| `mine_from_origin` | 25 | não | Permite que `try_break_as_player` atinja blocos fora do alcance normal a até 16 blocos da extração original, ou até a distância que o operador definir para o plugin. Também requer `mine_as_player`. Com `require-trusted-plugins=true`, as duas requerem concessões explícitas, mesmo para plugins confiáveis. |
| `mining_observer` | 26 | não | Leia um histórico limitado de mineração e dos blocos exibidos nas proximidades. No modo estrito, até plugins confiáveis precisam de autorização explícita. |
| `visibility_control` | 27 | não | Controla temporariamente uma visibilidade mais restrita para um jogador da região. No modo estrito, até plugins confiáveis precisam de autorização explícita. |
| `whole_world` | 28 | não | Alcança todos os jogadores, blocos e entidades do servidor a partir de qualquer chamada. Os eventos, comandos, tarefas, mensagens e resultados assíncronos do plugin rodam no escopo `server`, em uma única thread enquanto nenhuma região é processada. |
| `live` | 31 | não | Mantém memória entre chamadas e altera qualquer mundo, entidade e jogador na hora, na thread do servidor, sem orçamento de tick. Um plugin que a recebe e não é nativo, ou que foi compilado com um SDK anterior ao 1.22, não é carregado. |
| `hold_tick` | 30 | não | Levar até 5 segundos em um tick, como código escrito para o Paper pode, onde outro plugin seria interrompido no orçamento de tick. O servidor espera por ele, e o log diz quando isso aconteceu. Com `require-trusted-plugins=true`, precisa da concessão do operador ou de um plugin confiável. |
| `data_folder` | 29 | não | Lê e grava a pasta que `data_folder` indica em `plugin.toml`, `plugins/<data_folder>/`, com chamadas que respondem na hora. Com `require-trusted-plugins=true`, precisa da autorização do operador ou de um plugin confiável. |
| `world_files` | 61 | não | Lê os arquivos de todos os mundos do servidor com `world_file_open`. Isso inclui o inventário, o baú do Ender e a posição de cada jogador. Com `require-trusted-plugins=true`, precisa da autorização do operador ou de um plugin confiável. |
| `server_log` | 62 | não | Recebe cada linha que o servidor escreve no log, com o evento `log_lines`. O log pode conter dados privados: os endereços IP dos jogadores, o que eles dizem e os comandos que executam, com as senhas que houver neles. Com `require-trusted-plugins=true`, precisa da autorização do operador ou de um plugin confiável. |
| `tcp_listen` | 60 | não | Abrir portas TCP e aceitar as conexões que chegam, no que `listen` em `plugins/capabilities.toml` permite. Com `require-trusted-plugins=true`, requer concessão explícita, mesmo para plugins confiáveis. |
| `web` | 32 | não | Repassar solicitações web de fora a um programa desta máquina que antes só ela alcançava. |
| `reserved_loot` | 33 | não | Reserva baús e barris que ainda não foram abertos de acordo com a tabela de saque. No modo estrito, até plugins confiáveis precisam de autorização explícita. |
| `ore_settings` | 34 | não | Altera quatro configurações de minérios em `calcite.properties` para a próxima inicialização. O proprietário deve autorizar isso explicitamente, mesmo para plugins confiáveis com `require-trusted-plugins=false`. |
| `pause_hold` | 35 | não | Permite que o servidor continue processando ticks sem jogadores. O proprietário precisa conceder a capacidade explicitamente até para plugins confiáveis. A negação tem prioridade. |
| `broadcast_filter` | 36 | não | Lê e filtra as mensagens do sistema enviadas por `server_broadcast`, incluindo a permissão e os destinatários. O modo estrito exige uma concessão explícita até para plugins confiáveis. |
| `recovery_read` | 37 | não | Ler instantâneos e resultados de recuperação. Nos dois modos, o proprietário precisa conceder essa permissão explicitamente, mesmo a plugins confiáveis. Uma recusa tem prioridade. |
| `recovery_history` | 38 | não | Acompanhar alterações confirmadas no inventário e mortes. Nos dois modos, o proprietário precisa conceder essa permissão explicitamente, mesmo a plugins confiáveis. Uma recusa tem prioridade. |
| `recovery_write` | 39 | não | Solicitar uma recuperação com verificação do estado atual. Nos dois modos, o proprietário precisa conceder essa permissão explicitamente, mesmo a plugins confiáveis. Uma recusa tem prioridade. |
| `recovery_compensate` | 40 | não | Permitir que um plugin com acesso de escrita à recuperação conceda compensações. Nos dois modos, o proprietário precisa conceder essa permissão explicitamente, mesmo a plugins confiáveis. Uma recusa tem prioridade. |

### Importações por capacidade {#imports-by-capability}

Um `plugin.wasm` que importe uma destas funções de `calcite_v1` precisa solicitar a capacidade em `plugin.toml`. O diretório de plugins confere as importações do envio nesta tabela antes da revisão. Funções não listadas não exigem capacidade.

| Capacidade | Importações |
| --- | --- |
| `events` | `event_subscribe`, `event_lookup`, `event_subscribe_filtered`, `event_set_required`, `event_levels` |
| `commands` | `command_register`, `command_add`, `command_remove` |
| `world_write` | `player_teleport`, `entity_spawn`, `entity_remove`, `entity_teleport`, `entity_set_velocity`, `entity_damage`, `entity_heal`, `entity_add_effect`, `entity_nbt_merge`, `block_set`, `blocks_write`, `block_entity_nbt_merge`, `chunk_section_write`, `inventory_set`, `team_create`, `team_remove`, `team_format`, `player_set_team`, `entity_remove_effect`, `player_heal`, `container_set_loot_table`, `player_merchant_reset`, `player_give_experience`, `player_set_food`, `world_set_border_size`, `world_set_border_center`, `world_set_pvp`, `world_set_spawning`, `world_set_difficulty`, `world_set_time`, `world_set_weather`, `terrain_request`, `world_restore`, `player_grant_sequence`, `player_grant_items`, `player_teleport_cost`, `player_equipment_effects`, `world_guards_set`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_copy`, `player_teleport_cost_points`, `player_give_levels`, `player_set_experience`, `block_decay_leaves`, `chunk_load`, `player_move_by`, `crafting_transfer`, `world_guards_read`, `player_merchant_preview`, `player_item_sequence`, `player_item_transaction`, `player_set_enchantment_seed`, `player_set_post_effects`, `player_change_post_effect`, `player_resend_post_effects`, `entity_swing`, `entity_hurt_animation`, `player_spin_attack`, `projectile_hit_entity`, `player_teleport_request`, `entity_nbt_remove`, `player_ally_rules`, `player_set_ally_rule`, `player_remove_ally_rule`, `entity_damage_with`, `world_set_void_damage`, `terrain_request_batch`, `entity_display_update`, `player_drop_slot`, `player_drop_stack`, `world_drop_item`, `world_feature_preview`, `world_set_game_rule`, `world_set_border_effects`, `scoreboard_change`, `player_advancement_change`, `menu_open`, `menu_close`, `menu_set_title`, `menu_set_property`, `player_select_slot`, `player_set_cooldown`, `recipe_add`, `recipe_remove`, `recipe_reset`, `recipe_book_change`, `menu_set_offers`, `entity_act`, `world_act`, `block_act`, `world_change`, `map_change`, `menu_leave`, `block_update`, `chunks_load`, `connection_go_on`, `connection_act`, `advancement_load`, `advancement_remove`, `player_add`, `brew_mix_add`, `brew_mix_remove`, `brew_mix_reset` |
| `player_admin` | `player_set_game_mode`, `player_kick`, `player_transfer`, `player_set_abilities`, `player_reconfigure`, `player_change_server`, `player_run_command`, `player_set_permissions`, `player_run_command_now`, `permission_answers` |
| `persistence` | `data_read`, `data_write`, `data_remove`, `player_data_read`, `player_data_write` |
| `messaging` | `event_define`, `event_fire`, `message_send_plugin`, `service_export`, `service_lookup`, `service_call`, `server_plugins`, `plugin_services`, `plugin_description` |
| `virtual` | `inventory_open_virtual`, `virtual_create`, `virtual_update`, `virtual_show`, `virtual_hide`, `virtual_destroy`, `player_set_prefix`, `player_set_prefix_layer`, `player_open_book`, `inventory_track_virtual`, `inventory_edit_virtual`, `inventory_close_virtual`, `inventory_set_virtual_title`, `player_set_skin`, `player_reset_skin`, `inventory_set_virtual_interactive`, `player_set_suffix`, `pause_dialog_set`, `dialog_show`, `world_set_biome_remap`, `world_clear_biome_remap` |
| `files` | `async_file` |
| `sqlite` | `async_sql` |
| `registries` | `registry_register`, `block_states_register`, `recipe_register`, `data_pack_file`, `loot_table_add`, `data_pack_put`, `data_pack_read` |
| `providers` | `provider_claim`, `permission_invalidate`, `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target`, `mob_attack`, `goal_remove`, `goal_move`, `goal_add`, `path_malus_set`, `path_block_type_set`, `provider_claim_ops`, `worldgen_claim`, `brain_sensor_edit`, `brain_behavior_edit`, `worldgen_generator` |
| `dynamic_worlds` | `world_create`, `world_unload`, `storage_claim`, `world_open_state`, `storage_file_read`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_sync`, `world_snapshot`, `world_rollback`, `world_delete`, `storage_file_read_at`, `storage_file_write_at`, `storage_file_size`, `storage_current_handle`, `world_template_list`, `world_regenerate`, `world_open`, `world_close`, `terrain_next`, `terrain_make`, `world_move_out`, `world_remove`, `world_clone` |
| `console` | `command_run_console`, `server_set_setting`, `command_run_now` |
| `net_http` | `async_http`, `player_profile_by_name`, `player_profile_by_uuid` |
| `sockets` | `async_socket`, `async_start_tls` |
| `raw_packets` | `packet_intercept`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace`, `packet_intercept_for`, `connection_translate`, `frame_replace`, `frame_emit`, `connection_protocol_set`, `connection_disconnect`, `connection_set_encryption`, `connection_set_compression`, `connection_login_complete`, `registry_remap_fallback`, `connection_server_steers`, `connection_clicks_by_item`, `connection_use_once`, `connection_resend`, `connection_resend_chunk`, `connection_resend_light`, `frame_next`, `connection_loads_pack` |
| `auth` | `auth_complete` |
| `modded_clients` | `channel_register`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `custom_payload_channel`, `pack_registry_send`, `recipe_stream`, `recipe_holders_stream`, `net_payload_kind`, `channel_open`, `channel_close`, `player_send_payload`, `channel_open_quietly` |
| `session_op` | `player_set_op_level`, `player_clear_op_level` |
| `management_rpc` | `rpc_register` |
| `moderation` | `player_ban_create`, `player_ban_read`, `player_ban_pardon`, `access_read`, `access_change` |
| `mine_as_player` | `try_break_as_player`, `break_blocks_as_player`, `break_batch_result` |
| `action_audit` | `world_changes_watch`, `world_changes_read` |
| `udp_listen` | `async_udp_listen` |
| `mining_observer` | `player_mining_views`, `mining_visibility_settings`, `mining_visibility_stats` |
| `visibility_control` | `player_visibility_profile`, `player_set_visibility_profile` |
| `whole_world` | `argument_look` |
| `live` | `live_event`, `live_block_get`, `live_blocks_read`, `live_block_set`, `live_block_break`, `live_block_update`, `live_signal`, `live_signal_set`, `live_tick_schedule`, `live_block_entity_read`, `live_block_entity_write`, `live_chunk_state`, `live_worlds`, `live_world`, `live_clip`, `live_collide`, `live_level_event`, `live_destroy_progress`, `live_sound`, `live_particles`, `live_game_event`, `live_explode`, `live_drops`, `live_loot`, `live_light`, `live_biome`, `live_survives`, `live_entities`, `live_entity`, `live_entity_by_uuid`, `live_entity_spawn`, `live_item_spawn`, `live_entity_remove`, `live_entity_place`, `live_entity_move`, `live_entity_motion`, `live_entity_set`, `live_entity_read`, `live_entity_write`, `live_entity_kept`, `live_entity_keep`, `live_entity_client`, `live_entity_slot`, `live_entity_hurt`, `live_entity_ride`, `live_entity_riders`, `live_entity_stack`, `live_entity_stack_set`, `live_watchers`, `live_chunk_watchers`, `live_player`, `live_player_stack`, `live_player_stack_set`, `live_player_give`, `live_player_cooldown`, `live_player_grant`, `live_player_stat_add`, `live_player_using`, `live_menu_open`, `live_menu_slots`, `live_menu_slot`, `live_menu_number`, `live_menu_close`, `live_container`, `live_container_read`, `live_container_set`, `live_container_side`, `live_container_may`, `live_tag`, `live_resources`, `live_resource`, `live_item`, `live_burn_time`, `live_act`, `live_stack_encode`, `live_stack_decode`, `live_stack_json`, `live_may_build`, `live_craft`, `live_player_stacks`, `live_block_shape`, `live_block_entity_client`, `live_portal_exit`, `live_entity_effect`, `live_fluid_tick`, `live_scores`, `live_objective_add`, `live_score_set`, `live_player_stat_value`, `live_text_resolve`, `live_entity_level`, `live_entity_box`, `live_entity_seat`, `live_entity_held`, `live_entity_spawn_data`, `live_entity_numbered`, `live_entity_extra`, `live_entity_watch`, `live_block_projectile`, `live_entity_attacked`, `live_entity_event`, `live_tree`, `live_entity_through`, `live_dispense`, `live_entity_block_effects`, `live_may_build_as`, `live_block_boxes`, `live_may_use`, `live_entity_swing`, `live_map`, `live_map_mark`, `live_map_unmark`, `live_map_mark_data`, `live_data_fix`, `live_block_placed`, `live_guarded`, `live_chunk_pause`, `live_storage_read`, `live_storage_move`, `live_entity_swing_animation`, `live_entity_get`, `live_entity_hurt_animation`, `live_minecart_explode`, `live_raider`, `live_raider_join`, `live_raider_leave`, `live_player_hook`, `live_hook_pull`, `live_hook_retrieve`, `live_craft_preview`, `live_item_info`, `live_fluid_info`, `live_sign_editor`, `live_sign_editor_set`, `live_explode_with_source`, `live_score_triggerable`, `live_score_set_triggerable`, `live_player_stack_cooldown`, `live_environment`, `live_environment_at`, `live_entity_sounds`, `live_clip_hits`, `live_entity_weapon`, `live_player_stat_edit`, `live_team`, `live_team_of`, `live_team_entry`, `live_team_members`, `live_team_edit`, `live_team_move`, `live_spawner`, `live_cart_spawner`, `live_spawner_edit`, `live_cart_spawner_edit`, `live_spawner_reset`, `live_cart_spawner_reset`, `live_trial_spawner`, `live_entity_active_item`, `live_actor_controls`, `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit`, `live_objective`, `live_objective_edit`, `live_score`, `live_score_edit`, `live_score_reset`, `live_equipment_apply`, `live_conversion_state`, `live_conversion_edit`, `live_mob_timer`, `live_mob_timer_set`, `live_creeper_fuse`, `live_creeper_fuse_edit`, `live_bee_timers`, `live_bee_timers_edit`, `live_explode_at`, `live_storage_slot_move`, `live_player_revoke`, `live_scoreboard_names`, `live_display_slot`, `live_objective_remove`, `live_team_page`, `live_entry_reset`, `live_item_storage_read`, `live_item_storage_move`, `live_mob_link`, `live_mob_link_set`, `live_mob_spot`, `live_mob_spot_set`, `live_raids`, `live_raid_heroes`, `live_raid_set` |
| `hold_tick` | `async_wait` |
| `data_folder` | `data_folder_read`, `data_folder_write`, `data_folder_append`, `data_folder_stat`, `data_folder_list`, `data_folder_make`, `data_folder_remove`, `data_folder_rename`, `database_open`, `database_close`, `database_run`, `database_prepare`, `database_step`, `database_reset`, `database_set`, `database_columns`, `database_copy`, `database_result`, `data_folder_space`, `data_folder_set_modified`, `world_folder_stat`, `world_folder_list`, `data_folder_read_part` |
| `world_files` | `world_file_open`, `world_file_read`, `world_file_close` |
| `tcp_listen` | `async_tcp_listen` |
| `web` | `web_route`, `web_url` |
| `ore_settings` | `ore_setting` |
| `pause_hold` | `server_pause_hold` |
| `recovery_read` | `recovery_query`, `recovery_result` |
| `recovery_history` | `recovery_watch` |
| `recovery_write` | `recovery_apply` |

## Exportações {#exports}

| Símbolo | Assinatura C | Retorno | Finalidade |
| --- | --- | --- | --- |
| `calcite_v1_plugin_abi` | `uint32_t calcite_v1_plugin_abi(void)` | A versão da ABI usada para compilar o plugin, como `major << 16 \| minor`. | Lido antes de tudo. Um plugin com versão principal diferente da do host é recusado com uma mensagem clara (D35). |
| `calcite_v1_bind` | `uint32_t calcite_v1_bind(const CalciteHostV1* host)` | A versão da ABI do plugin em caso de sucesso, ou 0 se a tabela for inválida ou sua versão principal for diferente. | Só para plugins nativos. Entrega a tabela do host ao plugin. A camada nativa do SDK a guarda e usa nas chamadas. O host chama uma vez, após `calx_init` e antes de `on_load`. Só nativo. |
| `calcite_v1_on_load` | `int32_t calcite_v1_on_load(uint64_t ctx)` | Zero ou mais em caso de sucesso. Um status negativo faz o carregamento falhar e o host o registra. | Carrega o plugin em contexto global na fase de carregamento. Registre aqui comandos, permissões, eventos, registros, provedores e serviços. |
| `calcite_v1_on_unload` | `int32_t calcite_v1_on_unload(uint64_t ctx)` | Zero ou mais em caso de sucesso. | Descarrega o plugin em contexto global, antes de recarregar, transferir numa reinicialização a quente ou encerrar. Os dados do host ficam com o host. |
| `calcite_v1_on_call` | `int32_t calcite_v1_on_call(uint64_t ctx, uint32_t kind, uint64_t target, uint32_t input_len)` | Zero ou mais em caso de sucesso. Um status negativo conta como falha para a desativação automática (D25). | Todas as outras chamadas do host ao plugin: eventos, comandos, tarefas, mensagens, operações de provedores, serviços, conclusões assíncronas, pacotes e tarefas de configuração. |
