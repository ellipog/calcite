---
title: Configuração
description: server.properties, calcite.properties, ícone do servidor e listas de acesso.
---

# Configuração

A pasta de um servidor Calcite é parecida com a de um servidor vanilla, e o Calcite lê os arquivos do vanilla do mesmo jeito que o vanilla lê, então dá para mover a pasta de um servidor sem mudar nada. As configurações do próprio Calcite ficam em um arquivo separado, o `calcite.properties`.

## server.properties {#serverproperties}

O arquivo do vanilla, lido como o vanilla lê: UTF-8, ou ISO-8859-1 se não for, com as regras do Java para escapes, linhas continuadas e comentários. Uma configuração que não existe ou que não consegue ser interpretada fica no valor padrão.

Ao iniciar, o servidor reescreve o arquivo como o vanilla faz, então um servidor novo ganha um arquivo com todas as configurações que o vanilla tem, nos valores padrão do vanilla. A única exceção é `white-list`, que é `true` no do vanilla e `false` no do Calcite ([por quê](../../../../../rig/differences/properties-whitelist-default.md)). As chaves que o vanilla não lê são mantidas como estão.

O [gerador de server.properties](https://calcitemc.com/pt/server-properties-generator) cria o arquivo para um servidor novo, e o [editor de MOTD](https://calcitemc.com/pt/minecraft-motd-editor) cria a linha `motd` e o ícone.

O que cada configuração faz:

| Configuração | O que faz |
| --- | --- |
| `server-ip`, `server-port` | Onde ele escuta. Deixe `server-ip` vazio para todos os endereços IPv4 e IPv6. A porta é 25565 por padrão |
| `online-mode` | Confere as contas dos jogadores na Mojang. Ligado por padrão |
| `motd`, `max-players`, `enable-status`, `hide-online-players` | O que aparece na lista de servidores |
| `enable-legacy-status`, `status-contact-details` | Se ele responde à lista de servidores de clientes anteriores à 1.7, ligado por padrão, e dados de contato enviados com o status |
| `white-list` | Deixa entrar só os jogadores de `whitelist.json` e os operadores. Desligado por padrão |
| `enforce-whitelist` | Também expulsa quem já está no servidor e não está na whitelist, quando a whitelist é ligada ou recarregada, ou quando alguém é tirado dela. Desligado por padrão |
| `level-name`, `level-seed`, `level-type`, `generate-structures` | A pasta do mundo e como um mundo novo é criado |
| `generator-settings` | As camadas e o bioma de um mundo superplano novo, em JSON, com `level-type=minecraft:flat` |
| `initial-enabled-packs`, `initial-disabled-packs` | Os datapacks que já vêm ativados e os que vêm desativados em um mundo novo, por ID, separados por vírgulas |
| `max-world-size` | Até que distância de 0, 0 a borda do mundo pode chegar, em blocos. 29999984 por padrão, que é o máximo |
| `gamemode`, `difficulty`, `hardcore` | Um nome, como `creative`, ou o número do vanilla |
| `force-gamemode` | Coloca os jogadores no `gamemode` toda vez que entram. Desligado por padrão |
| `spawn-protection` | Até que distância do spawn só operadores podem construir, em blocos, enquanto houver algum operador. 16 por padrão, 0 desliga |
| `allow-flight` | Não expulsa jogadores por voar no modo sobrevivência. Desligado por padrão |
| `player-idle-timeout` | Expulsa quem fica sem fazer nada por esse número de minutos. 0, o padrão, nunca expulsa |
| `op-permission-level`, `function-permission-level` | O nível de permissão de operadores novos, 4 por padrão, e o das funções de datapacks, 2 por padrão |
| `broadcast-console-to-ops`, `broadcast-rcon-to-ops` | Avisa os operadores do que os comandos do console e do RCON fizeram. Ligado por padrão |
| `pause-when-empty-seconds` | Pausa o mundo depois desse número de segundos sem ninguém online. 60 por padrão, 0 ou menos nunca pausa. O [sono profundo](../hosting.md#deep-sleep) desliga o servidor em vez disso |
| `max-chained-neighbor-updates` | Quantas atualizações de bloco uma única mudança pode provocar. 1000000 por padrão, abaixo de 0 não há limite |
| `view-distance`, `simulation-distance` | Até onde os jogadores enxergam e até onde o mundo roda, em chunks |
| `network-compression-threshold`, `rate-limit` | Pacotes maiores que esse valor são comprimidos; o jogador que envia mais pacotes por segundo que `rate-limit` é expulso |
| `enforce-secure-profile`, `prevent-proxy-connections`, `accepts-transfers` | Chat assinado, verificações de proxy e transferências, como no vanilla |
| `chat-spam-threshold-seconds`, `command-spam-threshold-seconds` | A rajada de mensagens e de comandos que um jogador pode enviar |
| `log-ips` | `false` registra `IP hidden` no lugar de todo endereço |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `require-resource-pack`, `resource-pack-prompt` | O resource pack oferecido aos jogadores |
| `enable-code-of-conduct` | Mostra a cada jogador, no idioma dele, os arquivos `.txt` de `codeofconduct/`, para ele aceitar antes de entrar |
| `bug-report-link` | O link que o menu de pausa do jogo oferece para reportar um bug |
| `region-file-compression`, `sync-chunk-writes` | Como os arquivos de região são escritos |
| `entity-broadcast-range-percentage` | A que distância os jogadores veem entidades, como porcentagem do alcance de cada tipo |
| `max-tick-time` | Se um tick demorar esse tanto de milissegundos a mais, o servidor para e escreve um crash report em `crash-reports/`. Um servidor que só está atrasado continua rodando. 60000 por padrão, `-1` desliga |
| `enable-rcon`, `rcon.port`, `rcon.password` | Console remoto. Desligado por padrão, e também enquanto a senha estiver vazia. Porta 25575 |
| `enable-query`, `query.port` | Responde a consultas GameSpy 4, em UDP. Desligado por padrão. Porta 25565. `query-plugins` em `calcite.properties` define se ele lista os plugins |
| `management-server-enabled`, `management-server-host`, `management-server-port`, `management-server-secret`, `management-server-allowed-origins`, `status-heartbeat-interval` | O servidor de gerenciamento: o endereço, `localhost` por padrão, a porta, em que 0 escolhe uma livre, as 40 letras e dígitos com que um cliente se autentica, criados quando o arquivo é escrito pela primeira vez, as origens web aceitas e os segundos entre os avisos de status que ele envia, 0 para nenhum. Desligado por padrão |
| `management-server-tls-enabled`, `management-server-tls-keystore`, `management-server-tls-keystore-password` | TLS para o servidor de gerenciamento, ligado por padrão, com um keystore PKCS #12. A senha também pode vir da variável de ambiente `MINECRAFT_MANAGEMENT_TLS_KEYSTORE_PASSWORD`. Só TLS 1.3 ([por quê](../../../../../rig/differences/management-server-tls.md)) |
| `text-filtering-config`, `text-filtering-version` | Um serviço de filtro de texto para o chat, placas e livros. A versão 0, o padrão, funciona. A versão 1, o Player Safety Service, ainda não consegue se autenticar |
| `allowed-connection-ids` | Deixa entrar só conexões cujo endereço tem um destes valores de `_id`, separados por vírgulas. Vazio deixa entrar todas |
| `key-rotation-period-seconds` | De quanto em quanto tempo a chave que criptografa os logins é trocada. 60 por padrão, 0 troca a cada login |
| `use-native-transport`, `enable-jmx-monitoring` | Nada no Calcite: elas configuram a JVM do vanilla |

Como proteção contra floods, o Calcite mantém no máximo `max-players` + 256 conexões de jogo, 32 conexões RCON e 32 clientes de gerenciamento ao mesmo tempo, e fecha as que passarem disso.

## calcite.properties {#calciteproperties}

As configurações do próprio Calcite, no mesmo formato e lidas do mesmo jeito. Um servidor que não tem o arquivo escreve um, com cada configuração no valor padrão e um comentário explicando o que ela faz:

<!-- calcite.properties -->

Uma configuração que impede o servidor de iniciar, como o forwarding sem segredo, aparece no log como `Failed to start the minecraft server: ...`.

## O ícone do servidor {#the-server-icon}

`server-icon.png`, ao lado do `server.properties`, é a imagem da lista de servidores. Precisa ser um PNG de 64 × 64, como o vanilla confere.

## Quem pode entrar {#who-may-join}

O Calcite lê as listas do vanilla ao iniciar, no formato em que o vanilla as escreve, e cria uma lista vazia onde não houver:

| Arquivo | O que guarda |
| --- | --- |
| `whitelist.json` | Os jogadores que `white-list=true` deixa entrar, por UUID e nome |
| `ops.json` | Operadores, com o `level` deles e se podem entrar em um servidor cheio, `bypassesPlayerLimit` |
| `banned-players.json` | Jogadores banidos, com o motivo e quando o banimento termina, se terminar |
| `banned-ips.json` | Endereços banidos |

Os jogadores recebem as mesmas mensagens que o vanilla mostra: que estão banidos, por quê e até quando, que não estão na whitelist ou que o servidor está cheio. `ban`, `pardon`, `whitelist`, `op` e `deop` alteram as listas e as salvam, como os do vanilla. Uma lista editada à mão é lida de novo quando o servidor inicia ou, no caso da whitelist, com `whitelist reload`.

## Tentativas de login {#tries-to-log-in}

O vanilla deixa um endereço tentar fazer login quantas vezes quiser. Em um servidor público, `login-throttle=4000` em `calcite.properties` recusa a tentativa de um endereço que tentou há menos de 4 segundos e pede ao jogador que espere um pouco.

Um endereço também pode ter no máximo 32 conexões abertas cujos jogadores ainda não entraram, contando as consultas da lista de servidores. As que passarem disso são fechadas na hora, e o log registra isso no máximo uma vez por minuto para cada endereço. Um endereço IPv6 conta junto com o resto do seu /48. Jogadores que já entraram não contam, então qualquer número deles pode jogar de um mesmo endereço. `pending-connections-per-address` define o limite, e `0` o remove, como no vanilla.

`127.0.0.1` e os endereços de redes privadas, incluindo os `100.64.0.0/10` do Tailscale, não têm limite, já que um proxy ou túnel seu pode dar um deles a todos os jogadores. Com `velocity-forwarding` ligado, nenhum endereço tem. Se um proxy ou túnel externo der a todos os jogadores um único endereço público, aumente o limite.

## Pacotes de recursos lentos {#slow-resource-packs}

Um jogo até a 1.12.2, que um plugin como o [Refract](older-versions.md#calcite) deixa entrar, fica parado enquanto carrega um pacote de recursos e não responde nada até terminar. Em um computador lento, isso pode levar mais do que os 15 a 30 segundos que o vanilla espera por uma resposta. Por isso o Calcite espera mais por um jogador de uma dessas versões que recebeu a oferta de um pacote.

| Configuração | Padrão | O que define |
| --- | --- | --- |
| `resource-pack-load-seconds` | `120` | Por quantos segundos o Minecraft 1.12.2 e anteriores, quando um plugin os deixa entrar, podem ficar sem responder enquanto carregam um pacote de recursos, de 0 a 600. Para os demais vale o tempo do vanilla, e com `0` também para eles |

Se a conexão cair nesse meio tempo, o jogador pode continuar aparecendo como online por esse tempo. A partir da 1.13, os jogos respondem enquanto carregam, então não têm tempo extra.

## Movimentos atrasados {#late-moves}

Quando o servidor ou a conexão de um jogador trava por um instante, vários movimentos dele chegam de uma vez. O vanilla então manda de volta quem está rápido, como com um tridente com Correnteza ou um élitro. O Calcite aceita esses movimentos se não forem mais do que o jogador teve tempo de fazer e nenhum for mais longo do que um único movimento pode ser.

| Configuração | Padrão | O que define |
| --- | --- | --- |
| `late-move-ticks` | `10` | Quantos ticks de movimentos atrasados são aceitos de uma vez, de 0 a 20. Um número maior ajuda jogadores com conexão ruim, mas deixa clientes modificados irem mais longe de uma vez. `0` verifica os movimentos exatamente como o vanilla |

## Chat sem assinatura {#unsigned-chat}

Com `enforce-secure-profile=true`, toda mensagem de chat precisa ser assinada pelo jogo de quem escreve. Jogadores na 1.19.2 e anteriores, que um plugin como o [Refract](older-versions.md#calcite) deixa entrar, não conseguem assinar de um jeito que possa ser verificado, então as mensagens deles são recusadas.

| Configuração | Padrão | O que define |
| --- | --- | --- |
| `unsigned-chat-for-older-versions` | `false` | Deixa jogadores na 1.19.2 e anteriores usarem o chat sem assinar. Todos os outros ainda precisam assinar |

Do que você abre mão:

- Qualquer jogador pode ter isso entrando com uma versão mais antiga, ou com um jogo modificado que diz ser uma. Com isso ligado, assinar é escolha de cada jogador.
- As mensagens deles não podem ser denunciadas à Mojang nem ocultadas na tela de interações sociais do jogo. Elas também chegam a quem escolheu “Apenas chat seguro” ou tem uma conta que só permite chat com amigos. Banimentos, `/msg` e plugins de chat funcionam como para todos os outros.
- Só o login do próprio servidor mostra quem escreveu. O log marca o chat deles e o `/me` com `[Not Secure]`. Sussurros e mensagens de equipe não são registrados.

Com `enforce-secure-profile=false` ou `online-mode=false`, ninguém precisa assinar e esta configuração não faz nada.

## Anti-xray {#anti-xray}

Um cliente de x-ray desenha o mundo sem a pedra, então mostra cada minério e cada baú enterrado que o servidor envia. O anti-xray do Calcite para de enviar o que nenhum jogador consegue ver. Vem desligado e funciona em camadas, cada uma ligada em `calcite.properties`; as outras precisam de `hide-ores=true`.

- `hide-ores=true` envia cada bloco que vale a pena achar (um minério, um baú ou outro contêiner, um spawner e afins) cercado pelos seis lados por blocos opacos inteiros como a pedra da própria dimensão: um minério no granito como pedra, um abaixo de y 0 no Overworld como ardósia profunda. O que não está cercado é enviado como é. Quando um bloco ao lado de um oculto é quebrado, queimado, explodido ou empurrado, o oculto é enviado como é no mesmo tick, então os jogadores nunca veem nada estranho. A entidade de bloco de um baú oculto também não é enviada, e a paleta de uma seção nunca cita um tipo oculto.
- `hide-ores-decoys=veins` acrescenta pequenos veios de minério falso aqui e ali no fundo da rocha, dos tipos que surgem naquela altura; `full` envia como minério todo bloco de rocha fundo o bastante, os verdadeiros entre eles, e um cliente de x-ray vê uma parede de minério. Nunca há um falso a menos de 5 blocos de ar, de um fluido ou de um bloco que deixa ver através, e os falsos de que uma escavação se aproxima são enviados como são antes que o jogador chegue a eles, então minerar nunca mostra um.
- `hide-ores-raycast=true` também oculta os mesmos blocos nas paredes de cavernas que a luz do dia não alcança. Cada jogador recebe os que estão a até 3 seções (48 blocos) da sua só enquanto uma linha dos seus olhos chega a eles, e além disso, até a distância de visão, os das cavernas ligadas à sua. Trabalha para cada jogador a cada tick, em duas threads em segundo plano, por isso é a camada mais cara.
- `hide-ores-extra-blocks` lista mais blocos para ocultar, por ID, separados por vírgulas.

O que um chunk oculta depende só dos seus blocos, nunca de quem está olhando, então o pacote dele é calculado uma vez, nas threads que codificam pacotes, e compartilhado por todos os jogadores que o recebem. Com o anti-xray desligado, cada pacote é byte a byte o de antes.

| Configuração | Padrão | O que faz |
| --- | --- | --- |
| `hide-ores` | `false` | Envia minérios, baús, spawners e afins cercados como a pedra ao redor |
| `hide-ores-decoys` | `false` | `false`, `veins` ou `full`: minérios falsos no fundo da rocha. `true` vale como `veins` |
| `hide-ores-raycast` | `false` | Também os oculta em paredes escuras de cavernas, até que um jogador consiga vê-los |
| `hide-ores-extra-blocks` | vazio | Mais blocos para ocultar, por ID, separados por vírgulas, como `vault,trial_spawner` |

Uma mudança vale a partir da próxima inicialização, e o servidor diz ao iniciar o que está ligado. Enquanto o anti-xray está ligado, o `/mspt` tem uma linha com o tempo dele.

Um plugin só pode alterar estas quatro opções de `calcite.properties`. Ele precisa pedir `ore_settings` em `plugin.toml`, e você precisa concedê-la em `plugins/capabilities.toml`, mesmo com `require-trusted-plugins=false` ou se o plugin for confiável. Substitua `oretools` pelo ID dele.

```toml
[plugins.oretools]
grant = ["ore_settings"]
```

Se a capacidade também estiver em `deny`, a recusa prevalece. Reinicie para aplicar a nova permissão. Confira no log o ID do plugin e os valores anteriores e novos ou um erro de gravação. As mudanças salvas entram em vigor na próxima inicialização. O arquivo `calcite.properties` deve existir, estar em UTF-8, permitir gravação e ter no máximo 256 KiB. Defina cada chave a alterar apenas uma vez e em uma só linha.

## Quebra da semente {#seed-cracking}

A semente de um mundo decide onde ficam os minérios, as estruturas e os saques. Quem conhece a semente, ou a descobre a partir do que o cliente do jogo mostra, consegue mapear o mundo inteiro offline e ir direto aos diamantes, às fortalezas e às cidades antigas. O Calcite é de código aberto, então a forma como ele transforma uma semente em um mundo também não é segredo.

Com `seed-protection=true` no `calcite.properties`, o Calcite posiciona os minérios (inclusive os grandes veios de ferro e cobre), os outros elementos do terreno, as estruturas, as salas e tesouros dentro delas e o saque sorteado sem semente própria, como as recompensas de cofres, a pesca e o que blocos e criaturas deixam cair, a partir de uma chave secreta em vez da semente. O terreno, os biomas e as cavernas continuam seguindo a semente, então o mundo tem a mesma cara, se joga do mesmo jeito e os jogadores não percebem nada. Uma semente conhecida ou quebrada mostra onde ficam os morros, mas não onde há algo de valor. Isso não impede o x-ray.

- A chave é criada na primeira vez que o servidor inicia com a opção ativada e é salva na hora na pasta do mundo, em `data/calcite/worldgen_secret.dat`. Ela nunca é enviada aos jogadores, gravada no log nem exibida. Faça backup dela junto com o mundo e deixe-a de fora das cópias do mundo que você compartilhar: com ela, qualquer um consegue descobrir de novo onde tudo fica.
- Só os chunks gerados enquanto a opção está ativada são posicionados assim. Ativada em um mundo já jogado, o que já foi gerado continua como está. Chunks novos ao lado de antigos podem cortar um veio ou uma árvore na borda, como qualquer troca de semente faria. `/locate` e os olhos de ender só encontram estruturas posicionadas com a chave, então uma vila gerada antes, em terreno já explorado, deixa de ser encontrada por eles.
- Desativada de novo, os chunks novos voltam a seguir a semente. Ativada de novo, continua com a mesma chave.
- Se o arquivo da chave for perdido, a próxima inicialização com a opção ativada cria uma chave nova, e os chunks novos ficam posicionados de forma diferente dos antigos. Se o arquivo existir mas não puder ser lido, o servidor não inicia e pede para restaurar uma cópia ou apagá-lo.
- O mundo continua sendo um mundo comum: o vanilla o abre, ignora o arquivo da chave e gera os chunks novos a partir da semente.
- `/seed` continua mostrando a semente aos operadores.
- Custa alguns microssegundos por chunk, e só quando chunks são gerados.

## Grandes explosões de TNT {#big-tnt-explosions}

Quando milhares de TNTs explodem juntas, o vanilla calcula cada explosão no tick em que ela deve ocorrer, e o servidor fica parado até terminar. `tnt-max-tick-time=20` em `calcite.properties` mantém o servidor rodando: quando um tick já levou 20 milissegundos, a TNT que ainda não teve sua vez espera o próximo.

- Toda a TNT acaba explodindo, e as explosões continuam empurrando a que espera. Demora mais até a última explodir, e os jogadores veem a TNT que espera parada no ar.
- Cada TNT espera tantos ticks quanto as outras, e a TNT sempre tem pelo menos 5 milissegundos de cada tick.
- O resto do tick vem depois da TNT, então os ticks duram mais do que a configuração diz. Por isso 20 serve para a maioria dos servidores, e não 50.
- Enquanto toda a TNT couber no tempo que tem, tudo explode no mesmo tick que no vanilla. Se não couber, um canhão de TNT pode errar. Deixe a configuração desativada onde isso importar mais do que o lag.

Vem desativada por padrão e não faz nada enquanto o servidor grava suas entradas.

## Máquinas de lag {#lag-machines}

Algumas máquinas são feitas para deixar o servidor lento, e algumas fazendas fazem isso sem querer. Duas configurações em `calcite.properties` limitam o que o vanilla não limita. As duas vêm desativadas por padrão.

| Configuração | Padrão | O que define |
| --- | --- | --- |
| `vehicle-crowd-limit` | `0` | Quantos outros carrinhos e barcos cada um empurra em um tick. No vanilla, em uma pilha cada um empurra todos os outros, então o dobro leva quatro vezes mais tempo. `24` serve para a maioria dos servidores. `0` significa sem limite |
| `falling-block-limit` | `0` | Quantos blocos, como areia, cascalho e bigornas, podem estar caindo ao mesmo tempo em uma dimensão. Os demais ficam onde estão até que outros tenham pousado. `5000` serve para a maioria dos servidores. `0` significa sem limite |

- Com `vehicle-crowd-limit`, os carrinhos e barcos acima do limite passam uns pelos outros naquele tick. Em menor número no mesmo lugar, agem como no vanilla.
- Com `falling-block-limit`, toda a areia ainda cai, só que mais tarde. Até chegar ao limite, os blocos caem como no vanilla. Uma estalactite que cai com o limite atingido pode se partir em pedaços, e cada um solta um item.

## Várias threads {#multithreading}

Gerar, iluminar, carregar e salvar chunks, e codificar e comprimir pacotes, acontece em threads próprias. Com três processadores ou mais, o servidor também divide entre várias threads uma parte de cada tick nas dimensões em que os jogadores estão longe uns dos outros, a uns 30 chunks ou mais: a geração natural de mobs, os ticks aleatórios, como o crescimento das plantações, a chuva e a neve. As entidades ficam sempre em uma só thread, então nada muda enquanto todos estiverem no mesmo lugar.

Nesse caso, os mobs surgem e as plantações crescem pelas regras e no ritmo do vanilla, mas não exatamente nos lugares que o vanilla escolheria.

Para desativar, defina `parallel-regions=false` no `calcite.properties` e reinicie o servidor. O padrão, `auto`, depende de quantos processadores o servidor pode usar, e `true` ativa também com um ou dois. Ao iniciar, o servidor registra `parallel-regions (regiões em paralelo): ativado` ou `parallel-regions (regiões em paralelo): desativado`.

## Idioma {#language}

Os comandos próprios do Calcite, as mensagens no jogo (avisos de reinício e crash na hotbar, motivos de desconexão e upgrade, andamento da pré-geração) e o visual de console e logs próprios do Calcite estão disponíveis em inglês (`en`), chinês simplificado (`zh`), japonês (`ja`), espanhol (`es`), português do Brasil (`pt`), norueguês bokmål (`nb`), sueco (`sv`), alemão (`de`) e polonês (`pl`).

Por padrão, `calcite.properties` vem com `language=auto`:

- No jogo, cada jogador vê as mensagens do Calcite no idioma do cliente Minecraft dele, com fallback para inglês nos idiomas ainda não traduzidos.
- Terminais interativos detectam o locale do sistema (`LC_ALL`, `LC_MESSAGES`, `LANG`); pipes, painéis de hospedagem e `logs/latest.log` mantêm a compatibilidade com o vanilla.
- Definir `language=pt`, `zh`, `ja`, `es`, `nb`, `sv`, `de`, `pl` ou `en` (ou tags como `pt-BR`, `zh-CN`, `nb-NO` e `sv-SE`) fixa o idioma do servidor.
- Operadores e o console podem trocar o idioma na hora com `/language [auto|en|zh|ja|es|pt|nb|sv|de|pl]`.
- Qualquer mensagem de reinício ou crash personalizada em `calcite.properties` é mantida exatamente como escrita.

## Heartbeat {#heartbeat}

Para contar quantos servidores Calcite estão ativos sem coletar métricas, o servidor manda um pequeno HTTPS POST para `https://calcitemc.com/api/heartbeat` 3 minutos depois de iniciar e depois uma vez por hora. O corpo da requisição tem só um UUID aleatório por instalação, guardado em `cache/heartbeat-id`:

```json
{"id":"123e4567-e89b-42d3-a456-426614174000"}
```

Nada mais é enviado: nenhuma informação do sistema ou do hardware, nem contagem ou nomes de jogadores, nem nome do mundo, MOTD, porta ou endereço. Quem recebe desliga os logs de acesso HTTP, descarta os cabeçalhos de IP encaminhado e guarda só `(id, last_seen)`, para contar os servidores únicos ativos numa janela de 90 minutos. Também guarda o máximo de cada dia. A [página inicial](https://calcitemc.com/pt) mostra os dois números.

O heartbeat roda numa thread em segundo plano com timeouts curtos, falha em silêncio quando está offline e nunca roda durante `--replay` nem em sessões do rig de testes. Para desligar, coloque `heartbeat=false` no `calcite.properties`.

## Atualizações e upgrades {#updates-and-upgrades}

O Calcite separa atualizações dentro da mesma versão de upgrades para versões mais novas do Minecraft:

- `update` baixa a nightly mais recente para a sua versão atual do Minecraft, ou a última versão estável se o servidor acompanha essas, verifica o SHA-256 diretamente em `https://github.com/ellipog/calcite/releases/download/<tag>/SHA256SUMS`, salva o binário atual e a biblioteca Wasmtime ao lado dele como `calcite.prev` e `libwasmtime.so.prev` (no Windows `wasmtime.dll.prev` e `calcite.pdb.prev`, no macOS `libwasmtime.dylib.prev`), troca os dois pelos novos juntos e faz um reinício sem queda sem desconectar jogadores (no Linux e macOS; no Windows renomeia o `.exe` em execução e reinicia de forma limpa). Uma build sem biblioteca Wasmtime, como as da 26.3, deixa a biblioteca ao lado do servidor como está. Use `update check` para só consultar, `update <tag>` para uma build específica, como `update 1.0.0`, e `update rollback` para restaurar o binário e a biblioteca anteriores. Depois de uma atualização interrompida e desfeita, o binário e a biblioteca em execução já são os de antes dela, então `update rollback` avisa que não há atualização para reverter e os deixa como estão. Se a última mudança incluiu plugins, `update rollback` também devolve `plugins/` e `plugins-data/` no reinício, e se foi só de plugins, deixa o binário como está (veja [Plugins em upgrades e rollbacks](../hosting.md#plugins-across-upgrades-and-rollbacks)). `update --plugins` atualiza também os plugins instalados. Primeiro ele verifica o diretório de plugins que o `calcite.properties` escolhe (veja [O diretório de plugins](#the-plugin-directory)) e interrompe a atualização se essa verificação falhar.
- `update channel` diz se o servidor acompanha as nightlies ou as versões estáveis, e `update channel release` e `update channel nightly` trocam isso. O que eles mudam é `update-channel` no `calcite.properties`, que é `auto` por padrão: nightlies em uma nightly, versões estáveis em uma versão estável. A troca sozinha não instala nada. Se o servidor roda uma nightly com mudanças que a última versão estável não tem, o `update` avisa e não instala nada, a não ser que você acrescente `--force` ([Nightlies e versões estáveis](start.md#nightlies-and-stable-releases)).
- `upgrade` (ou `upgrade <version>`) faz upgrade para uma versão mais nova do Minecraft (recusando downgrades). Antes de fazer backup ou baixar qualquer coisa, verifica cada plugin em `plugins/` contra o destino: a versão principal da API de plugins em `api_version`, um `mc_version` fixado e números de `protocol` fixados. Lista cada plugin que não é compatível e o motivo e, em uma linha separada, cada plugin que não dá para verificar porque a versão da API de plugins ou o protocolo do destino não é conhecido, e para. Releases de antes de o `releases.json` informar o protocolo não o têm, então, contra uma delas, um plugin que fixa `protocol` sempre para o upgrade. `upgrade <version> --force` continua mesmo assim; `--no-plugins` não pula a verificação. Se houver plugins que rodam em WASM, ele então baixa a release e verifica se cada um ainda compila com a biblioteca Wasmtime dela. Se algum não compilar, o upgrade para, e `--force` não pula isso. Depois, por padrão, faz backup da pasta do mundo em `backups/pre-upgrade-<from>-<timestamp>/` e, se houver plugins, de `plugins/` e `plugins-data/` em `backups/pre-upgrade-<from>-<timestamp>-plugins/` (`--no-backup` pula os dois), desconecta os jogadores com o aviso da nova versão e inicia o binário atualizado. Atualizações de plugins ainda não fazem parte de um upgrade. Use `upgrade check` para listar versões mais novas do Minecraft.

Uma build Legacy x86-64-v2 (veja [Baixar uma build nightly](start.md#download-a-nightly)) só faz update e upgrade para builds Legacy. Quando a release que ela instalaria não tem arquivo Legacy, o `update` e o `upgrade` param com uma mensagem antes de fazer backup ou baixar qualquer coisa, e nunca instalam a build Standard x86-64-v3, que precisa de AVX2.

A descoberta de releases lê `https://calcitemc.com/api/releases.json` para evitar limite de API do GitHub em IPs compartilhados de hospedagem, enquanto os arquivos e checksums são baixados diretamente do GitHub Releases.

Só `upgrade` passa para uma versão mais nova do Minecraft. `update` pode rodar sozinho, com duas configurações do `calcite.properties`:

- `auto-update` é `check` por padrão, que avisa no console quando sai uma build mais nova. `apply` a instala, e `off` não faz nenhum dos dois. A verificação acontece 15 segundos depois do início e, a partir daí, a cada 6 horas. Onde a variável de ambiente `CI` ou `GITHUB_ACTIONS` está definida, fica desligado.
- `auto-update-when` é `anytime` por padrão. Com `empty`, o `apply` espera até não haver ninguém online.

Pelo RCON, `update` e `upgrade` exigem `restart-into-from-rcon=true`; `update check`, `upgrade check` e `update channel` sozinho, não.

## Plugins {#plugins}

Plugins podem exibir elementos virtuais para jogadores selecionados sem alterar o placar do mundo.

O padrão `plugin-reload-registry-policy=refuse` exige `/restart` para alterar os registros sincronizados. Use `reconfigure` para acrescentar entradas e fazer [alterações compatíveis nos itens](../plugins/registries.md#items-on-vanilla-clients) sem desconectar os jogadores. Os IDs, os intervalos de estados de blocos e os identificadores de referência existentes não mudam. O plugin também pode substituir, desativar ou restaurar seus próprios itens com base do vanilla. Outras alterações em entradas existentes, exceto nas receitas do próprio plugin, e mudanças nos hooks de rede ainda exigem `/restart`. O recarregamento não é permitido durante a gravação ou a reprodução.

Com `reconfigure`, o comando `/plugin reload` permite ao plugin adicionar, alterar ou remover suas próprias [receitas](../plugins/registries.md#recipes). Se apenas as receitas mudarem, os jogadores continuam jogando sem passar por uma nova configuração do cliente.

Ao [recarregar em execução](../plugins/reloading.md#services) um plugin que exporta serviços, o servidor também verifica se a nova versão pode manter os handles usados pelos plugins que o chamam.

`/plugin install <id>` instala um plugin da loja: veja [Instalar plugins](installing-plugins.md). Para adicionar um por conta própria, coloque-o em `plugins/`, ao lado de `server.properties`:

| O quê | Carrega como |
| --- | --- |
| `name.calcite` | Um zip com `plugin.toml` e pelo menos uma destas opções: `plugin.wasm`, bibliotecas nativas em `native/` ou código-fonte em `src/`. `data/` e `assets/` são opcionais |
| `name.wasm` | Um módulo WASM avulso com um manifesto opcional `name.toml` ao lado |
| `name.so`, `name.dll`, `name.dylib` | Uma biblioteca nativa, com seu `plugin.toml` como `name.toml` ao lado, se tiver |
| Uma pasta com `plugin.toml` e `calx.toml` | Código-fonte confiável, compilado quando `compile-source-plugins` está ativado ou o servidor inicia com `--dev`, e guardado em `cache/plugins/` |

Para instalar um plugin WASM, escolha **uma só opção**: coloque `plugins/hello.calcite` com apenas `plugin.toml` e `plugin.wasm` na raiz do zip ou coloque `plugins/hello.wasm` e `plugins/hello.toml` lado a lado.

Por padrão, um plugin fora de `trusted-plugins` prefere o `plugin.wasm` do pacote; se ele não existir, usa o build nativo compatível. Um plugin listado prefere o build nativo para o sistema e a CPU do servidor (por exemplo, `native/linux-x64.so`). Se nenhum build nativo for compatível, usa o `plugin.wasm`, se houver.

Com `require-trusted-plugins=true` entra o modo estrito: bibliotecas nativas pré-compiladas fora da lista são recusadas, capacidades elevadas exigem concessões explícitas em `plugins/capabilities.toml` e pacotes `data/` embutidos só são carregados por plugins nativos confiáveis. Nesse modo, um pacote fora da lista com build nativo compatível é recusado mesmo quando inclui `plugin.wasm`, a menos que `wasm-plugins` selecione WASM.

Para usar o `plugin.wasm` de um plugin no lugar, adicione o ID dele a `wasm-plugins` (separados por vírgula). Ele passa a rodar em WASM mesmo que tenha um build nativo ou não esteja em `trusted-plugins`, e um plugin listado sem `plugin.wasm` não é carregado. `wasm-plugins=*` faz o mesmo com todos os plugins que têm `plugin.wasm`. Um que não tenha é carregado como seria sem a opção, e o console o cita uma vez ("roda de forma nativa: ele não tem build WASM para wasm-plugins=*"). É possível combinar `*` e IDs: um ID listado sem `plugin.wasm` continua sendo recusado.

Um plugin forçado a WASM mantém suas capacidades: com `require-trusted-plugins=true`, um confiável continua recebendo todas as que pede, exceto `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `ore_settings`, `pause_hold`, `mine_as_player` e `protect_mining`, como no nativo, e todas funcionam em WASM. O pacote `data/` dele não é carregado, porque só plugins nativos carregam pacotes `data/` embutidos. Ele também roda de outro jeito:

- `usize` e `isize` têm 32 bits, não 64.
- `plugin-heap-mb` limita a memória de cada uma das instâncias dele, e não o que uma única chamada ocupa, e essa memória dura entre chamadas e nunca diminui. As chamadas dele compartilham uma instância, e um plugin de terreno tem até 16 a mais para as etapas de geração do mundo.
- Uma chamada que passa do orçamento de tempo é interrompida onde estiver, cerca de 1 ms depois (16 ms no Windows). Uma chamada nativa só é interrompida quando o combustível acaba, se foi compilada com ele, e uma que termina atrasada conta como falha.
- Depois de um pânico, uma trap ou uma chamada interrompida por passar do orçamento, a próxima chamada do plugin roda numa instância nova, então o que ele guardava na própria memória se perde. O que o servidor guarda para ele, como os dados e as tarefas, permanece. Um plugin que pede `hold_tick`, como os convertidos de Java, é iniciado de novo desde o começo no fim do tick e perde o que não tinha salvado.

Um replay roda os plugins de `plugins/` com o `calcite.properties` atual, seja qual for o que a gravação rodou. Fazer o replay de uma gravação com outro `wasm-plugins` só bate se os dois builds se comportarem igual.

O Wasmtime é uma biblioteca compartilhada, separada do manifesto do plugin. Ao carregar o primeiro plugin WASM, o servidor procura primeiro o arquivo indicado por `CALCITE_WASMTIME` e depois `libwasmtime.so`, `wasmtime.dll` ou `libwasmtime.dylib` ao lado do executável do servidor. Ele não baixa o Wasmtime automaticamente.

Os nomes das entradas do pacote não podem se repetir. O limite é de 512 MiB tanto em disco quanto após a descompactação, com no máximo 128 MiB por entrada, 256 MiB para `plugin.wasm` e 1 MiB para `plugin.toml`. Um plugin nativo pode registrar até 128 linhas e 64 KiB por chamada, contando as quebras de linha dentro das mensagens.

Eles são lidos em paralelo quando o servidor inicia e carregados na ordem que suas dependências exigem, e o console mostra quanto tempo cada um levou. Uma chamada de plugin que entra em pânico ou estoura `plugin-tick-budget-ms` é interrompida sem parar o servidor e deixa um relatório em `crash-reports/plugin-<time>-<id>.txt`. Depois de `plugin-fault-limit` falhas assim em `plugin-fault-window-seconds`, o plugin é desativado e os operadores são avisados no chat. Com `plugin-fault-limit=0` nenhum é desativado, e `fault-limit` em `plugins/capabilities.toml` define o limite de um único plugin ([Falhas](../plugins/capabilities-and-budgets.md#faults)). Se o provedor de permissões for desativado, só os operadores de nível 4 mantêm as permissões disponíveis dos plugins até que ele seja carregado de novo ou outro plugin assuma a função. Com `plugin-permission-fallback=true`, vale o padrão de cada permissão. Os jogadores podem receber permissões que antes lhes eram negadas. A mesma regra vale se `permissions` em `plugins/overrides.toml` indicar um ID de plugin válido e nenhum plugin assumir o controle das permissões. Se isso ocorrer na inicialização, o Calcite registra um aviso no log. Reinicie o servidor depois de corrigir o identificador. O Calcite verifica essa configuração ao iniciar e quando o plugin recarregado assume, mantém ou deixa essa função.

Os orçamentos contam o tempo de CPU que as chamadas de um plugin usam na thread delas, então o tempo que a máquina gasta com outras coisas, como quando está sobrecarregada ou usando swap, não conta contra o plugin. Passado o quádruplo de um orçamento em tempo real, e nunca menos que a margem de espera, um plugin estoura o orçamento seja qual for o tempo de CPU, o que pega um que dorme ou espera um lock ou E/S. A margem de espera é `plugin-call-wait-ms` em `calcite.properties` (1000 ms por padrão, de 50 a 10000), e `wait-ms` sob `[plugins.<id>]` em `plugins/capabilities.toml` a define para um plugin. Plugins que podem segurar o tick e instâncias live mantêm a margem maior. No Linux e no Windows, esse tempo real não inclui o tempo em que a máquina segurou a thread, como quando todos os processadores estão ocupados ou o limite de CPU de um contêiner acabou. No Windows ele conta se a thread também dormiu ou esperou por algo mais ou menos nesse momento, e no macOS conta sempre, porque eles não dizem quanto foi. Uma chamada que o servidor interrompe para cumprir o prazo do próprio tick, antes de o orçamento do plugin acabar, tem os efeitos descartados, mas não conta como falha. `plugin-worldgen-budget-ms` (500 por padrão) é o orçamento de cada etapa de um chunk que um plugin gera.

`plugin-terrain-tickets` limita o total de [solicitações de terreno](../plugins/api/world.md#terrain_request) pendentes e ativas de todos os plugins. O padrão é 16 e o mínimo é 1. Cada ticket aguarda até 100 ticks para o chunk terminar de carregar. Quando o chunk está completo, `plugin-terrain-ready-ticks` (padrão 100, mínimo 1) define por quanto tempo o ticket permanece ativo: valores até 100 limitam o tempo restante sem estendê-lo, enquanto valores acima de 100 mantêm o chunk carregado por essa quantidade de ticks. Um prazo curto serve para geração em segundo plano, mas pode descarregar o chunk antes que o plugin o leia. Aumentar qualquer uma dessas opções permite gerar ou manter mais chunks carregados ao mesmo tempo e pode aumentar o uso de memória e o tamanho do mundo.

Por padrão (`require-trusted-plugins=false`), o Calcite concede as capacidades conhecidas de `plugin.toml`, exceto `ore_settings`, `pause_hold` e as listadas em `deny`. O Calcite registra as capacidades elevadas concedidas na inicialização. Com `require-trusted-plugins=true`, capacidades elevadas são concedidas em `plugins/capabilities.toml`, que também pode revogar capacidades ou dar orçamentos próprios a um plugin (se o arquivo existir mas não puder ser lido ou analisado, nenhum plugin carrega até que seja corrigido):

```toml
[plugins.homes]
grant = ["console"]
deny = ["files"]
tick-budget-ms = 20
heap-mb = 512
```

Um plugin que exporta serviços roda nas chamadas de outros plugins, e qualquer plugin pode chamá-lo. Cada chamada a um serviço para no teto, o menor entre o orçamento por tick do serviço e o que sobra para quem chama menos 1 ms, e quem chama é cobrado no máximo por isso. Um serviço cujo tempo de CPU termina mais de 2 ms depois do teto tem culpa, não quem o chama (18 ms para um serviço WebAssembly no Windows), assim como um que leva em tempo real mais que o quádruplo do teto, e pelo menos a margem de espera. Esse limite em tempo real conta também o tempo real dos serviços que o próprio serviço chama, e nunca é maior que o que sobra para quem chama da sua própria margem de tempo real (o quádruplo do orçamento por tick ou a margem de espera, o que for maior), para a qual conta o tempo real dos serviços que ele chamou antes, nem menor que 2 ms depois do teto, e quem chama sem nada disso sobrando tem as chamadas a serviços recusadas. Ainda assim, o tick espera o serviço parar: um WebAssembly para no máximo cerca de 1 ms depois do teto, ou 16 ms no Windows, onde o temporizador do sistema anda em passos de 15,6 ms, e um nativo quando o combustível acaba, mais tarde quanto mais devagar o código dele roda para o combustível. Um serviço que tem uma falha grave por passar ainda mais do teto, como um nativo que dorme, segura o tick por mais tempo a cada vez, até que as falhas graves o desativem: com os padrões, depois de 5 em um minuto.

Abrir uma biblioteca nativa pré-compilada pode executar código antes que o Calcite a inspecione. Um plugin nativo fora da lista também roda sem isolamento. O Calcite avisa ao carregar uma biblioteca nativa fora da lista e registra capacidades elevadas concedidas automaticamente quando `require-trusted-plugins=false`. Só adicione o ID do plugin a `trusted-plugins` se confiar no binário, seja ele avulso ou parte de um pacote `.calcite`. No modo estrito (`require-trusted-plugins=true`), plugins fora da lista recebem apenas as 9 capacidades básicas ou concessões explícitas em `plugins/capabilities.toml`, enquanto plugins de confiança recebem todas as que solicitam, exceto `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `ore_settings`, `pause_hold`, `mine_as_player` e `protect_mining`, que precisam de concessões explícitas em `plugins/capabilities.toml`.

Durante o desenvolvimento, adicione a `trusted-source-plugins` apenas os IDs dos plugins em cujo código-fonte você confia, separados por vírgulas. Isso permite compilar com `--safe-only` sem conceder permissões extras nem autorizar bibliotecas pré-compiladas. Não há isolamento do sistema: até um módulo auxiliar pode gravar arquivos ou parar o servidor. Se o código usar `unsafe`, `extern`, C (`[c]`) ou dependências extras, use `trusted-plugins` em vez disso.

Nem `--dev` nem `compile-source-plugins` alteram a lista de confiança. O Calcite verifica a lista para pastas, código-fonte em pacotes e compilações em cache, e confere as bibliotecas em cache com o registro de compilação. Mantenha `plugins/` e `cache/plugins/` sob controle do servidor. `cache/plugins/compiled/` guarda o código compilado dos plugins WebAssembly, para que não sejam compilados de novo a cada inicialização. Ela ocupa até três vezes o tamanho dos arquivos `.wasm` deles e pode ser apagada com o servidor parado. Se um plugin derrubar o servidor, ele fica em quarentena até você executar `quarantine release <id>`.

As [câmeras e bordas](../plugins/virtual-objects.md#camera-and-border) são por jogador. Os [sons e partículas](../plugins/worlds-and-blocks.md) podem ser enviados a um jogador ou a quem estiver por perto.

### Pacotes de recursos de plugins {#plugin-resource-packs}

Os plugins podem dar pacotes de recursos aos jogadores de duas formas. Os dois tipos são baixados pela própria porta do jogo, então não há nada para configurar.

**O pacote feito das pastas `assets/` dos plugins** é oferecido a cada jogador que entra, separado do `resource-pack` do servidor. O jogador pode recusá-lo. O Calcite combina `assets/` dos pacotes ou das pastas de código-fonte dos plugins ativos. Se dois plugins fornecerem o mesmo caminho, prevalece o último a ser carregado e o Calcite registra o conflito. Depois de um recarregamento de plugins ou de um reinício sem queda, os jogadores conectados só recebem um pacote novo se o conteúdo tiver mudado. O comando original `/reload` não o gera novamente. Para ficar sem esse pacote, use `plugin-resource-pack-assets` como `false`.

**Os pacotes que um plugin publica** com o servidor em execução vão para os jogadores a quem o plugin dá o endereço. Se você escreve plugins, veja [Pacotes de recursos](../plugins/resource-packs.md).

O Calcite guarda em `cache/plugins/packs/` uma cópia de cada pacote servido pela porta do jogo e a apaga quando o pacote é substituído ou retirado, o plugin para de rodar ou o servidor para, por isso remover um plugin não deixa nenhuma para trás. Estas configurações em `calcite.properties` são para esses pacotes:

| Configuração | Padrão | O que define |
| --- | --- | --- |
| `plugin-resource-pack-assets` | `true` | Se os jogadores recebem a oferta do pacote feito das pastas `assets/` dos plugins |
| `plugin-resource-pack-url` | vazio | O começo do endereço de todos os pacotes, para quando os jogadores não conseguem baixar do endereço que usam para entrar. A porta do jogo responde aos pedidos que começam com ela, ou o endereço em `plugin-resource-pack-bind`, se estiver configurado |
| `plugin-resource-pack-bind` | vazio | Um endereço e uma porta próprios para os pacotes, como `127.0.0.1:8660`, para um servidor web ou proxy reverso que encaminhe os pedidos para ele. Configure também `plugin-resource-pack-url` com o endereço que os jogadores alcançam. O proxy não pode alterar o caminho da URL |
| `plugin-resource-pack-downloads-per-address` | `16` | Quantos pacotes um endereço IP pode baixar ao mesmo tempo pela porta do jogo. `0` significa sem limite |

- **Velocity:** Os clientes se conectam ao proxy, que não consegue entregar pacotes. Até você configurar `plugin-resource-pack-url`, os jogadores não recebem a oferta do pacote feito das pastas `assets/`, e os plugins não recebem endereço para os deles. Use um endereço que chegue diretamente a este servidor, como `http://203.0.113.5:25566/`, ou um servidor web que encaminhe os pedidos para ele.
- **Túneis e outros proxies TCP:** Não é preciso configurar nada se eles repassam as conexões sem alterá-las. Se fizerem todos os jogadores parecerem vir de um mesmo endereço IP, aumente `plugin-resource-pack-downloads-per-address` ou use `0`. Se só deixarem passar tráfego do Minecraft, os downloads falham e você precisa de `plugin-resource-pack-url`.
- **Largura de banda:** Os downloads dividem a conexão do servidor com o jogo. Somados, recebem no máximo 80 MiB por segundo, e até 256 podem ocorrer ao mesmo tempo. É esse o limite que protege o servidor. O limite por endereço só impede que um cliente ocupe todas as vagas.
- **Reinícios:** Com `crash-keep-players` ativado, um download continua durante um reinício sem queda. Sem ele, o download é cortado e o jogador precisa começar de novo.
- **Acesso:** A porta do jogo envia os pacotes por HTTP sem criptografia, e quem tiver o endereço de um pacote pode baixá-lo.

### Plugins convertidos de Java {#plugins-converted-from-java}

Um plugin feito a partir de um plugin Java para Paper tem `follows = "paper"` no seu `plugin.toml`, escrito pelo conversor. Enquanto um deles está rodando, o servidor faz estas coisas como o Paper:

| O quê | No jogo | Como no Paper |
| --- | --- | --- |
| O que é dito aos outros quando um jogador é expulso | Dá para clicar no nome | O nome é texto simples |
| O nome de quem escreve no chat | Dá para clicar no nome | O nome é texto simples |
| Quando um jogador entrou pela primeira vez e quando fez login pela última vez | Não é salvo | É salvo no arquivo do jogador, em `bukkit` e `Paper` |
| O espaço da barra de atalhos selecionado depois que um jogador morre e renasce | O primeiro | O que estava selecionado |
| A distância percorrida desde o último som de passo de um jogador, depois que ele morre e renasce | Contada do zero | Continua sendo contada |
| O que o cliente de um jogador recebe com o inventário ao renascer ou mudar de mundo | Sem atributos | Também os atributos do jogador |
| O que um jogador mantém ao morrer com `keepInventory`, para os progressos sobre itens no inventário | Conta como novo ao renascer | Não conta como novo |
| Seletores, pontuações e dados de um livro ao abri-lo ou colocá-lo em um atril | São substituídos pelos seus valores e o livro é marcado como resolvido | O livro fica como está |
| O que `/time` e dormir mudam em um mundo ao qual um plugin deu um horário próprio | O horário desse mundo e o que todos os outros compartilham | Só o horário desse mundo |
| Montar em um jogador | Nada pode | Um plugin pode fazer um jogador ou uma entidade montar |
| Um monstro que um plugin desses gera na dificuldade pacífica | Não pode ser gerado | É gerado e some um tick depois |
| Onde um jogador fica ao desmontar | Os plugins não ficam sabendo | Os plugins recebem isso como um teletransporte e podem recusá-lo ou escolher outro lugar |
| O que um jogador fica sabendo sobre um comando que não pode ser lido | Duas mensagens | Uma mensagem com as duas linhas |
| As sugestões para um comando quando não há nenhuma | Uma resposta vazia | Nenhuma resposta |
| Um jogador morto que ainda não renasceu | Pode usar o chat e executar comandos | Não pode |
| O que surge primeiro no mundo quando um mob morre | Os itens dele | A experiência dele |
| O que vem primeiro quando um jogador morre | A mensagem, e depois os itens dele | Os itens dele, e depois a mensagem |
| Um menu aberto quando o jogador morre | Fica aberto até o corpo sumir, um segundo depois | Fecha na hora, e o que está no cursor ou em uma grade de criação é jogado fora |
| O dano de um tridente arremessado que tem um `damage` próprio salvo | 8, antes dos encantamentos | O valor salvo, antes dos encantamentos |
| Quem recebe as permissões quando `/op` cita alguém que ainda não entrou, em um servidor que não verifica contas | Quem tem esse nome em letras minúsculas | Quem tem o nome exatamente como foi digitado |
| Onde os outros ouvem um bloco ser colocado | No bloco novo | No bloco clicado |
| O UUID de um mundo novo criado por um plugin assim | Sempre o mesmo para um mundo com esse nome | Um aleatório, guardado na pasta do mundo |
| Uma cópia da pasta de um mundo aberto que ainda tem o UUID desse mundo | Um plugin pode abri-la | Ela não é aberta, e o console diz o motivo |
| O que um plugin coloca na mão de um jogador, ou tira dela, quando um bloco está prestes a quebrar | Muda depois que o bloco quebra | Muda antes: o bloco solta de acordo com o que estiver na mão, e isso se desgasta |
| O que um plugin coloca no inventário de um jogador quando um item dele se desgasta ou é reparado | Nesse momento ele não pode colocar nada | Já está lá antes de o item se desgastar ou ser reparado |
| O que um item arremessado, uma bola de fogo, um projétil de shulker ou um foguete faz em um bloco quando um plugin assim cancela o impacto | Some sem seu efeito, e um foguete segue voando | Tem seu efeito, e só o bloco fica como está |
| Os tempos de uma fornalha ou de um suporte de poções que um plugin define pelo menu que um jogador tem aberto | Só são mostrados, até o bloco enviar os seus um tick depois | São definidos no bloco, que continua a partir daí |
| O que os outros recebem de uma caixa de shulker, um baú, uma trouxa ou uma besta carregada que alguém segura ou veste, ou que está no chão ou em uma moldura | Tudo o que há dentro | Uma caixa vazia, uma trouxa com papel conforme o quanto está cheia e uma besta com uma flecha ou um foguete comum. Quem tem o item no inventário vê tudo |
| O que o cliente de um jogador recebe quando a armadura ou a mão secundária muda com um menu aberto | Nada até o menu fechar | Cada mudança, um tick depois |
| O nome com que um jogador aparece | Aquele com que entrou | Um plugin pode mudá-lo até o jogador sair. As permissões e os dados salvos continuam sendo os da própria conta |

Todo o resto continua como no jogo, e em um servidor sem um plugin assim isto também continua. Para manter também estas coisas como no jogo, defina `follow-paper=false` em `calcite.properties`. O padrão é `true`. Um plugin convertido que conte com alguma delas pode então funcionar de um jeito diferente do Paper.

Alguns plugins precisam uns dos outros. Uns usam as classes de outro plugin, e outros consultam os demais antes de fazer algumas coisas por conta própria. Um que derruba árvores inteiras consulta sobre cada bloco, para que um plugin que protege terrenos possa recusar. No Calcite, as duas coisas só funcionam dentro de um mesmo pacote, então, convertidos separadamente, o primeiro quebra blocos em terrenos protegidos. Para converter todos os plugins de um servidor, coloque os jars deles em uma pasta e execute `calx tools/jar2calcite.calx PASTA --each plugins`. Os plugins que precisam uns dos outros ficam então em um mesmo pacote, e cada um dos demais recebe o seu. O conversor diz quais ficam juntos e por quê, e quais plugins continuam sem ser consultados sobre algo. O log do servidor também os mostra.

Para atualizar um plugin que está em um pacote com outros, troque o jar antigo pelo novo e execute o mesmo comando de novo, pois todos os plugins de um pacote precisam ser convertidos juntos. Uma chamada que demora demais termina com um erro no log, e os plugins continuam. Por padrão, isso acontece após 12,5 segundos, metade de `crash-hang-seconds`. Em uma máquina lenta com plugins pesados, defina `crash-hang-seconds=60` em `calcite.properties`, e uma chamada poderá levar 30 segundos. Jogadores cujo cliente não recebe nada por 30 segundos perdem a conexão mesmo assim. Se um deles falhar, ou se a chamada não terminar nem assim, todos os desse pacote param até você recarregá-lo. Um pacote comporta no máximo 256 MiB de código. Se nem todos os plugins que consultam uns aos outros couberem, ficam juntos primeiro os que consultam sobre blocos e depois os que consultam sobre dano e teletransportes. Com `--apart`, só os plugins que precisam das classes uns dos outros dividem um pacote. Para colocar todos os plugins em um só pacote, execute `calx tools/jar2calcite.calx PASTA plugins/converted.calcite`. Ele usa mais memória e demora mais para carregar.

A primeira inicialização com um plugin novo ou atualizado compila o plugin, e isso demora mais e precisa de mais memória do que as seguintes. Seis plugins levaram cerca de 30 segundos em um i9-13900K com 8 threads, e usaram no máximo 0,8 GiB com um pacote para cada um. Em um só pacote levaram cerca de 40 segundos e usaram 2 GiB. As inicializações seguintes levaram menos de um segundo e usaram no máximo 0,4 GiB. O log avisa antes de o servidor compilar um plugin que precisa de mais memória do que há livre.

Se o log disser que um plugin foi convertido com um conversor antigo, converta o jar dele de novo.

### Páginas web de plugins {#plugin-web-pages}

Plugins com a capacidade `web` podem ter páginas web, como um mapa, no endereço pelo qual os jogadores entram: `http://play.example.com:25565`. As páginas ficam na própria porta do jogo, então não é preciso abrir outra. Se você cria plugins, veja [Páginas web](../plugins/web-pages.md).

| Configuração | Padrão | O que define |
| --- | --- | --- |
| `plugin-web` | `true` | Se os plugins podem ter páginas web |
| `plugin-web-url` | vazio | Onde os navegadores encontram as páginas, para quando não podem usar o endereço pelo qual os jogadores entram. Os links que os plugins dão começam com ele. Se tiver um caminho, quem repassa as solicitações precisa retirá-lo |
| `plugin-web-bind` | vazio | Endereço e porta próprios para as páginas, como `0.0.0.0:8100`. Se estiver vazio, elas ficam na porta do jogo. Se só esta máquina alcança o endereço, configure também `plugin-web-url` |
| `plugin-web-connections-per-address` | `32` | Quantas conexões às páginas um mesmo IP público pode ter ao mesmo tempo. `0` significa sem limite |

- **HTTPS:** As páginas são enviadas por HTTP sem criptografia, então qualquer um no caminho pode lê-las, inclusive os logins. Para ter HTTPS, coloque na frente um servidor web como Caddy ou nginx. Faça com que ele repasse as solicitações à porta do jogo ou a `plugin-web-bind` sem mudar o cabeçalho `Host`, e coloque o endereço `https://` dele em `plugin-web-url`. Todos os visitantes passam então a parecer vir do servidor web.
- **Velocity:** Os navegadores não alcançam as páginas pelo proxy. Defina em `plugin-web-url` um endereço que chegue direto a este servidor, ou um servidor web que repasse as solicitações a ele.
- **Segurança:** Um plugin com `web` escolhe um programa desta máquina que os visitantes passam a alcançar. Com `require-trusted-plugins=true`, só a recebem os plugins em `trusted-plugins` e os que você autorizar.
- **Carga:** As páginas têm uma thread própria, então os visitantes não deixam o jogo lento, mas dividem a banda do servidor. Todas juntas têm no máximo 1.000 conexões e 64 MiB de memória para o que espera envio. No Linux e no macOS, cada conexão usa dois descritores de arquivo. O Calcite aumenta o próprio limite para eles, mas cabem menos conexões se `ulimit -Hn` for menor que 2.512.
- **Reinícios:** Com `crash-keep-players` ativado, as páginas continuam no ar durante uma falha e um reinício a quente no Linux e no macOS. Sem ele, as páginas abertas são cortadas, e os navegadores precisam se conectar de novo.
- **Windows:** As páginas na porta do jogo podem ter de esperar um tick demorado. Com `plugin-web-bind`, não.

### Agentes de IA {#ai-agents}

Com `agent-tools=true`, agentes de IA como Claude Code e Codex podem usar o servidor por MCP, cada um com a própria chave. Vem desativado por padrão.

1. Defina `agent-tools=true` e reinicie. O log diz onde os agentes se conectam: `http://localhost:25585/mcp`, ou na `management-server-port`, se você definiu uma.
2. Digite `agents add <name> <level>` no console. A chave é gravada em `agents/<name>.key`.
3. Passe ao agente o endereço, e a chave como bearer token: `Authorization: Bearer <key>`.

O nível é `look`, `play` ou `full`. Cada um também tem as ferramentas dos anteriores.

- **`look`** mostra como está o servidor e quem está online, os tempos de tick, a memória e quanto cada plugin custa, o log e as configurações, e os blocos, as entidades e um mapa de uma área. Não muda nada.
- **`play`** também tem um jogador próprio, chamado `AI-<name>`, que entra, olha em volta, anda, conversa no chat, quebra e coloca blocos, usa itens, luta, abre recipientes e fabrica. Ele não precisa de conta do Minecraft nem é conferido na lista de permissões, mas você pode expulsá-lo e bani-lo. Ele não ocupa a vaga de nenhum jogador e não precisa dormir para a noite passar. No máximo 8 jogam ao mesmo tempo. Cada agente tem um só jogador, então, para ter outro, adicione mais um agente. Ele sai quando o agente fica 10 minutos sem usá-lo e quando o servidor reinicia ou volta a um momento. O jogador não vê através das paredes, mas as ferramentas de `look` veem.
- **`full`** executa comandos como o console, muda configurações e roda ticks. Dê esse nível só a um agente a quem você confiaria o console. Os operadores ficam sabendo o que os comandos dele fazem. Ele não pode usar `/agents`. Como pelo RCON, só pode atualizar o Calcite e mudar plugins com `restart-into-from-rcon=true`. Também pode [salvar um momento](#moments) do servidor e voltar a ele.
- **Plugins:** Com `full`, um agente também pode escrever plugins em Calx, compilá-los e colocá-los no servidor. Para isso, o [Calx](https://calxlang.com) precisa estar no computador do servidor. Um plugin pode mudar qualquer coisa no jogo, então dê `full` só a um agente a quem você confiaria o servidor inteiro. Os plugins dos agentes rodam como WebAssembly em uma sandbox, e o código deles fica em `agents/plugins/`. Um plugin novo começa na próxima reinicialização. Essas ferramentas não mexem nos seus outros plugins. Nada disso precisa de `restart-into-from-rcon`.

- **Quem pode se conectar:** Só programas deste computador. Para outros, defina em `management-server-host` um endereço que eles alcancem e em `management-server-tls-keystore` o seu certificado. Sem TLS, os agentes não conseguem se conectar por ali.
- **Com o servidor de gerenciamento ativado:** Os agentes usam o endereço e a porta dele. Defina `management-server-port`, pois 0 escolhe uma nova a cada início.
- **Log:** O que cada agente faz fica em `logs/agents/<name>.log`.
- **Segredos:** Os agentes nunca veem senhas nem chaves. O texto que os jogadores escreveram vem marcado como deles, para o agente não confundir com o seu. Eles veem o resto do log e das configurações, como os endereços IP dos jogadores e a seed do mundo.
- **Remover um:** `agents remove <name>`. A chave para de funcionar na hora.

### Momentos {#moments}

`/moment save <name>` guarda o servidor inteiro como está agora: todas as dimensões, os jogadores e o que os plugins guardam. `/moment back <name>` leva o servidor de volta a esse ponto com os jogadores conectados, que veem uma tela de carregamento. Serve para testar algo e desfazer, e exige nível de permissão 4 ou o console.

- **Depois de voltar:** O jogo fica congelado até `/tick unfreeze`. Para que ele siga na hora, use `/moment back <name> run`.
- **O que fica como está:** O Calcite, os plugins e seus `config.toml`, as configurações, os operadores, a lista de permissões, os banimentos e os agentes.
- **Desfazer:** O servidor de antes fica guardado como o momento `before-going-back`. A próxima volta o substitui.
- **O que não dá para desfazer:** O que um plugin fez pela rede e os arquivos que um plugin nativo guarda por conta própria. `save_moment` e `list_moments` dizem a um agente quais plugins podem ter feito isso.
- **O que recomeça:** O que um mob perseguia, um baú aberto ou um bloco meio quebrado, como depois de reiniciar.
- **Espaço:** Os momentos ficam na pasta `moments`, no máximo 10, além do `before-going-back`. Os arquivos que não mudaram são compartilhados entre eles quando o disco permite. É preciso sobrar 1 GB livre.
- **Quando é recusado:** Um plugin de armazenamento guarda o mundo do servidor, as entradas estão sendo gravadas, o disco está cheio demais, ou uma pasta que precisa ser movida contém um link ou é um disco à parte. Voltar também é recusado se o momento é de outro mundo ou de outra versão do Minecraft, ou se falta um plugin que gerou o terreno dele.
- **No Windows e com `hot-restart=false`:** O servidor para e inicia de novo para voltar, então os jogadores precisam entrar outra vez. Com `crash-guard=false` ele não consegue.

Momentos não são backups, pois ficam no mesmo disco que o mundo.

### O diretório de plugins {#the-plugin-directory}

`update --plugins` baixa uma lista de chaves e um índice assinados de um diretório de plugins. Ele atualiza os pacotes `.calcite` instalados que constam nesse índice para versões posteriores aprovadas, mesmo quando o binário do servidor já está atualizado. Antes de instalar, verifica o ID, a versão e o SHA-256 exatos que foram aprovados. `--force` não pula a aprovação. Se o diretório retirou depois uma versão instalada, ele avisa e a deixa como está. Um plugin em execução é recarregado na hora quando dá; senão, a versão antiga continua até o próximo reinício. O servidor só reinicia sozinho quando o Calcite também é atualizado. Atualizações agendadas não instalam plugins. [`/plugin`](installing-plugins.md) só instala do diretório oficial.

Três configurações do `calcite.properties` escolhem o diretório:

| Configuração | Padrão | O que define |
| --- | --- | --- |
| `plugin-directory-url` | `https://plugins.calcitemc.com/` | De onde `keys.json`, `index.json` e `blobs/` são baixados: `https://` e terminando em `/`, ou `http://` só nesta máquina |
| `plugin-directory-id` | `official` | O ID que as assinaturas do diretório citam |
| `plugin-directory-root-keys` | vazio | As chaves raiz de um diretório que não seja o oficial: cada uma um ID de chave, um espaço e a chave pública em 64 dígitos hexadecimais minúsculos, separadas por vírgulas |

O diretório oficial, `official`, só é verificado pelas chaves raiz embutidas no Calcite. Nenhuma configuração adiciona uma: chaves raiz definidas junto com ele interrompem o `update --plugins`. Com outro endereço ele é um espelho, verificado com essas mesmas chaves.

Um diretório próprio precisa do seu próprio ID, do seu endereço e de pelo menos uma chave raiz. `calx src/directory/keys.calx public ROOT.pem` mostra a chave pública de uma chave raiz. Um ID que seja `official` com outras maiúsculas, como `Official`, é recusado.

Configurações que não podem ser usadas não impedem o servidor de iniciar: ao iniciar, ele registra o que está errado, e o `update --plugins` para com esse motivo, sem atualizar o Calcite, até que sejam corrigidas. O que foi visto de cada diretório fica em `plugin-directory/` ao lado do mundo, pelo ID.

#### Assinar um diretório estático {#signing-a-static-directory}

Um diretório próprio pode ser arquivos simples em uma hospedagem estática, assinados a partir de uma pasta de pacotes `.calcite` com `keys.calx sign-index`:

1. Crie as chaves. `calx src/directory/keys.calx dev --dir DIR` cria chaves descartáveis para testes em `DIR` (uma chave raiz, uma chave online e uma lista de chaves) e mostra o ID do diretório, `dev`, e a chave raiz para `plugin-directory-root-keys`. Para um diretório de verdade, crie as duas chaves com `keys.calx new`, guarde a chave raiz offline e assine a lista de chaves com `keys.calx sign-keys`. As opções desses comandos estão no início de `src/directory/keys.calx`.
2. Assine o índice:

   ```sh
   calx src/directory/keys.calx sign-index --online ONLINE.pem --online-id ID --keys keys.json \
       --directory ID --bundles BUNDLES --state STATE --out OUT
   ```

   Cada pacote novo em `BUNDLES` é verificado como o diretório oficial verifica um envio, e listado. `OUT` recebe `keys.json`, `index.json` e `blobs/`.
3. Envie `OUT` como está e defina `plugin-directory-url` com o endereço dele, `plugin-directory-id` com o ID e `plugin-directory-root-keys` com a chave raiz.

Guarde `STATE` e não o sirva: cada índice é numerado a partir do último que ele assinou, e o Calcite recusa um índice mais antigo, ou outro com o mesmo número. Se `STATE` se perder, faça a raiz assinar uma lista de chaves com `--index-floor` acima do último índice. Um índice vale por 7 dias, ou menos com `--days`, e nunca além do fim da chave online na lista de chaves, então assine de novo antes que ele expire. Os pacotes novos são listados pela ordem do nome do arquivo, e o Calcite considera o último listado de um plugin como a release mais recente dele. Uma release continua listada depois que o pacote dela sai de `BUNDLES`, até que `--withdraw SHA256` a retire para sempre. `--reason TEXT` guarda o motivo em `STATE` com cada release que ela retira. `sign-index` não escreve nada em `OUT` quando um pacote é recusado ou foi retirado pelo índice de lá, a lista de chaves é mais antiga que a que está lá, o índice teria número igual ou menor que o de lá, ou `OUT` contém algo além dos arquivos do diretório.

### Migração de arquivos de plugins {#migrating-plugin-files}

Se você atualizar a partir de uma versão em que a API de arquivos dos plugins usava `plugins/<id>/` diretamente, o Calcite não moverá os arquivos existentes de forma automática.

1. Pare o servidor e faça um backup de `plugins/`.
2. Mova para `plugins/<id>/files/` apenas os arquivos de dados que o plugin acessa pela API de arquivos. Mantenha os manifestos (`plugin.toml`), os binários, a configuração (`config.toml`) e os bancos de dados SQLite (`plugin.sqlite`) nos locais de origem.
3. Preserve cada caminho relativo. Por exemplo, crie `plugins/maps/files/tiles/` se necessário e mova `plugins/maps/tiles/spawn.json` para `plugins/maps/files/tiles/spawn.json`. Se o arquivo de destino já existir, não o sobrescreva. Compare as duas cópias e resolva as diferenças antes de reiniciar o servidor.
