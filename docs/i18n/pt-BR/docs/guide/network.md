---
title: Vários servidores em uma só porta
description: Rode um lobby e outros servidores de Minecraft em um só Calcite com o network.toml. Perfis, servidores que param enquanto estão vazios, como os jogadores trocam de servidor, o console e o que pode dar errado.
---

# Vários servidores em uma só porta

Um só Calcite pode rodar vários servidores atrás de uma única porta, como um lobby e um mundo de sobrevivência. Você os coloca em um arquivo, `network.toml`, e um comando inicia todos. Os jogadores passam de um para outro sem se desconectar, e sem precisar de mods nem de proxy.

Funciona no Linux e no macOS.

## Criar uma rede {#make-a-network}

1. Coloque o programa `calcite` em uma pasta nova e vazia.
2. Ao lado dele, crie um arquivo chamado `network.toml`:

   ```toml
   entry = "lobby"

   [servers.lobby]
   [servers.survival]
   ```

3. Inicie com `./calcite nogui`. Na primeira vez, ele para e pede que você aceite o EULA do Minecraft: leia, coloque `eula=true` em `eula.txt` e inicie de novo.
4. Entre pelo endereço do computador. Você está no `lobby`. [Um plugin](#let-players-change-server) leva os jogadores ao `survival`.

Cada servidor ganha uma pasta própria, com o mundo, os jogadores e as configurações dele:

```text
calcite
eula.txt
network.toml
servers/
  lobby/
  survival/
```

Se você já tem um servidor, mova os arquivos dele para `servers/survival/`, ou para a pasta com o nome que quiser dar a ele.

## Como o arquivo funciona {#how-the-file-works}

| Parte | Para que serve |
| --- | --- |
| O começo do arquivo | A própria rede: a porta, quem recebe os jogadores novos, o que a lista de servidores mostra |
| `[defaults]` | Configurações para todos os servidores |
| `[profiles.NAME]` | Configurações para os servidores que as pedirem. Você escolhe o nome, e quantos servidores quiser podem usar o mesmo perfil |
| `[servers.ID]` | Um servidor. O ID é o nome da pasta dele, usado também pelos comandos e plugins |

Uma configuração do servidor vale mais que a do perfil dele, e a do perfil vale mais que a de `[defaults]`. Cada configuração é decidida à parte, então um servidor pode mudar uma das do perfil e manter o resto.

Um ID tem de 1 a 32 caracteres entre `a-z`, `0-9`, `_` e `-`, e não pode ser `network`.

## Um exemplo {#an-example}

```toml
entry = "lobby"
motd = "Nossa rede"
icon = "icon.png"

[defaults]
view-distance = 10

[profiles.hub]
idle = true
tick-rate = 10
gamemode = "adventure"
difficulty = "peaceful"
rules = { pvp = false, fall_damage = false }

[servers.lobby]
name = "Lobby"
profile = "hub"

[servers.lobby2]
name = "Segundo lobby"
profile = "hub"
max-players = 50

[servers.survival]
name = "Sobrevivência"
difficulty = "hard"
rules = { keep_inventory = true }
deep-sleep = true
deep-sleep-after-seconds = 300
```

## As configurações da rede {#the-networks-settings}

Elas ficam no começo do arquivo, antes da primeira linha entre `[colchetes]`.

| Configuração | O que faz |
| --- | --- |
| `entry` | O servidor de entrada, que recebe os jogadores novos e os que são mandados embora de outro. É obrigatório |
| `port` | A porta por onde os jogadores entram. 25565 por padrão |
| `ip` | O endereço em que a rede escuta. Todos os endereços por padrão |
| `online-mode` | Confere as contas dos jogadores na Mojang, para todos os servidores. Ligado por padrão |
| `motd` | O texto na lista de servidores. Por padrão, o `motd` do próprio servidor de entrada |
| `icon` | A imagem na lista de servidores, um PNG de 64 × 64 pixels, pelo caminho a partir do `network.toml`. Por padrão, o `server-icon.png` do próprio servidor de entrada |

## As configurações de um servidor {#a-servers-settings}

Estas funcionam em `[defaults]`, em um perfil e em um servidor:

| Configuração | O que faz |
| --- | --- |
| Qualquer uma do `server.properties` | Como `gamemode`, `difficulty`, `max-players` ou `level-seed`, com o mesmo nome. Veja [a lista](configuration.md#serverproperties) |
| Qualquer uma do `calcite.properties` | Como `heartbeat` ou `hide-ores`, com o mesmo nome. Veja [o arquivo](configuration.md#calciteproperties) |
| `rules` | Regras do jogo, como em `rules = { keep_inventory = true, random_tick_speed = 3 }` |
| `idle` | `true` congela o mundo, como o `/tick freeze` faz: nada de mobs, crescimento, passagem do tempo ou clima. Os jogadores ainda se movem, conversam no chat e usam comandos |
| `tick-rate` | Quantos ticks por segundo o servidor roda, de 1 a 10000. 20 por padrão |

Estas são de um servidor só:

| Configuração | O que faz |
| --- | --- |
| `name` | O que os jogadores veem. O ID por padrão |
| `profile` | O perfil que ele usa |

`server-port`, `server-ip` e `online-mode` são da rede, então um servidor não pode ter os seus. Ele também não pode ter `velocity-forwarding`, `velocity-secret`, `crash-guard`, `crash-keep-players` nem `record-inputs`.

## Deixar os jogadores trocarem de servidor {#let-players-change-server}

Um plugin leva os jogadores de um servidor para outro. O [exemplo Servers](../../plugins/samples/README.md#servers) tem uma lista e um comando para isso. Compile-o, coloque-o em uma pasta `plugins` ao lado do `network.toml` e inicie a rede de novo:

```text
network.toml
plugins/
  servers.toml
  servers.so
  servers/
    config.toml
servers/
```

No macOS, o programa se chama `servers.dylib`.

| O que os jogadores fazem | O que acontece |
| --- | --- |
| Apertam Esc e escolhem **Servidores** | Aparecem os outros servidores. Ao escolher um, vão para ele |
| Digitam `/server` | Aparece a mesma lista |
| Digitam `/server survival` | Vão para o `survival` |

As configurações dele ficam em `plugins/servers/config.toml`:

```toml
button = "Trocar de servidor"
title = "Para onde?"
icon = "compass"
icons = ["lobby=nether_star", "survival=iron_sword"]
hidden = ["lobby2"]
```

`button` é o texto na tela do Esc, `title` é o que fica sobre a lista, e `icon` aparece ao lado dos dois. Um ícone é um item, uma face de um bloco como `block/grass_block_side` ou a cabeça de um jogador como `player:Notch`. `hidden` deixa servidores fora da lista, e `/server` ainda leva a esses.

Para escrever seu próprio plugin, veja `player_change_server` em [Jogadores](../plugins/players.md).

## Plugins para todos os servidores {#plugins-for-every-server}

O que está na pasta `plugins` ao lado do `network.toml` vale para todos os servidores. O Calcite copia tudo para a pasta `plugins` de cada servidor quando a rede inicia.

- **Um plugin para um só servidor** vai em `servers/ID/plugins/`. Um servidor que tem a própria cópia de um plugin fica com ela, com as configurações.
- **Uma mudança** em um plugin ou nas configurações dele na pasta compartilhada chega a todos os servidores no próximo início. Se a cópia de um servidor também tinha sido alterada, ela fica ao lado da nova como `config.toml.old`.
- **Ao tirar um plugin** da pasta compartilhada, ele sai de todos os servidores no próximo início. O que ele salvou continua lá.
- **O que um plugin salva**, como as casas dos jogadores, é de cada servidor.
- **O `capabilities.toml`** da pasta compartilhada vale para os servidores que não têm um próprio. Os dois não são combinados, então um `deny` novo no compartilhado não chega a um servidor que tem o seu. Adicione-o lá também.

## Casos comuns {#common-setups}

### Um lobby que pesa pouco {#a-lobby-that-costs-little}

`idle` congela o mundo, e `tick-rate` e `simulation-distance` menores deixam menos coisa para o servidor fazer:

```toml
[profiles.hub]
idle = true
tick-rate = 10
view-distance = 6
simulation-distance = 3
gamemode = "adventure"
spawn-protection = 0

[servers.lobby]
profile = "hub"
```

### Servidores que param enquanto estão vazios {#servers-that-stop-while-empty}

Com `deep-sleep`, um servidor que está vazio há algum tempo salva, para e devolve a memória que usava:

```toml
[servers.survival]
deep-sleep = true
deep-sleep-after-seconds = 300
```

Ele inicia de novo quando um jogador vai para lá. O jogador é avisado de que o servidor está iniciando e continua jogando onde está até ele ficar pronto. O servidor de entrada sempre inicia junto com a rede. O RCON, o query e o servidor de gerenciamento mantêm um servidor acordado. Veja [Sono profundo](../hosting.md#deep-sleep).

### Seu próprio mundo {#your-own-world}

Pare a rede e coloque o mundo em `servers/ID/world/`, com o `level.dat` dele direto dentro de `world`. Sem um `level.dat`, o Calcite cria um mundo novo ali. [Migrar do vanilla ou do Paper](vanilla.md) fala mais sobre mundos de outros servidores.

### RCON em mais de um servidor {#rcon-on-more-than-one-server}

Cada um precisa de uma porta própria:

```toml
[defaults]
enable-rcon = true
rcon.password = "escolha uma bem longa"

[servers.lobby]
rcon.port = 25575

[servers.survival]
rcon.port = 25576
```

## O que os jogadores veem {#what-players-see}

- **Trocar de servidor.** Eles usam [um plugin](#let-players-change-server) e veem a tela de carregamento do jogo por um momento. Se o outro servidor estiver cheio ou não os deixar entrar, eles ficam onde estão e são avisados do motivo.
- **Ser mandado de volta.** Um jogador que é expulso ou banido de um servidor, ou cujo servidor para ou sofre um crash, vai para o servidor de entrada e fica sabendo o motivo. Quem é expulso do servidor de entrada é desconectado.
- **A lista de servidores.** Ela mostra os jogadores de todos os servidores, e o limite é a soma do `max-players` de cada um.
- **Uma conexão por conta.** Quando um jogador entra de novo com a mesma conta, a primeira conexão dele é fechada, esteja no servidor que estiver.

Os servidores não compartilham mais nada: inventários, operadores, banimentos e whitelists são de cada um.

## O console {#the-console}

Cada linha começa com o servidor de onde ela vem, como `[survival]`. O que você digita vai para a rede até você escolher um servidor.

| Comando | O que faz |
| --- | --- |
| `servers` | Lista os servidores e como está cada um |
| `use survival` | Daí em diante, manda o que você digita para o `survival` |
| `use network` | Volta para a rede |
| `start survival`, `stop survival` | Inicia ou para um servidor. Um que você para continua parado até você iniciá-lo |
| `restart survival`, `restart` | Reinicia um servidor, ou todos, um de cada vez. Os jogadores continuam no servidor |
| `update` | Instala o Calcite mais recente. Um servidor o roda primeiro, e depois os outros também reiniciam, um após o outro. Os jogadores continuam neles |
| `stop` | Para tudo |

Para virar operador no `survival`, digite `use survival` e depois `op SeuNome`.

`update` faz o mesmo se você o digitar em um servidor ou como `/update` no jogo. Se o novo build não iniciar, os outros servidores continuam no que têm. A rede em si, que segura a porta, passa para o novo build por último, e ninguém é desconectado. O resto, como `update check` e `update rollback`, está em [Atualizações e upgrades](configuration.md#updates-and-upgrades).

`upgrade`, que passa para uma versão mais nova do Minecraft, e `update --plugins` são para um servidor só, então escolha-o antes com `use`. `upgrade` também troca o programa de todos: faça antes o backup dos outros servidores e, depois, pare a rede com `stop` e inicie-a de novo.

## Mudar o arquivo {#changing-the-file}

O Calcite lê o `network.toml` quando a rede inicia, então digite `stop` e inicie-a de novo. O `restart` não lê o arquivo.

- **Tirar uma configuração** do arquivo não a desfaz: o servidor mantém o último valor. Em vez disso, escreva o valor que você quer.
- **Tirar um servidor** do arquivo nunca apaga a pasta dele.

## Quando a rede não inicia {#when-it-doesnt-start}

O Calcite confere o arquivo inteiro primeiro. Se algo estiver errado, ele não muda nada, não inicia nada e lista cada erro com o lugar onde está:

```text
network.toml: servers.lobby.idel: there's no such setting here.
```

| Ele diz | O que fazer |
| --- | --- |
| `there's no such setting here` | Confira a grafia. A linha continua com as que existem |
| `it's a game rule. Put it in rules` | Escreva como `rules = { pvp = false }` |
| `it's the network's` | Mova para o começo do arquivo, com o nome que a mensagem dá |
| `there's no [servers.lobby]` | `entry` cita um servidor que não está no arquivo |
| `port 25575 is lobby's rcon.port already` | Dê a cada servidor uma porta própria |
| `icon.png has to be a PNG of 64 by 64 pixels` | Redimensione a imagem ou salve-a como PNG |
