---
title: Como reiniciar um servidor de Minecraft sem expulsar os jogadores
description: Reinicie ou atualize um servidor de Minecraft com todo mundo conectado, usando o comando restart do Calcite, ou um proxy ou /transfer no Paper, no Fabric e no vanilla.
---

# Como reiniciar um servidor de Minecraft sem expulsar os jogadores

Servidores vanilla, Paper, Fabric e NeoForge desconectam todo mundo quando param. Há três jeitos de evitar isso:

| Jeito | Funciona com | O que os jogadores veem |
| --- | --- | --- |
| [O reinício do Calcite](#restart-calcite) | Calcite no Linux e no macOS | Uma pausa curta. Eles continuam no mundo |
| [Um proxy e um segundo servidor](#use-a-proxy-and-a-second-server) | Paper e Calcite, e Fabric ou Forge com um mod para isso | Eles vão para o segundo servidor e depois voltam |
| [`/transfer` e um segundo servidor](#use-transfer-and-a-second-server) | Qualquer servidor da Java Edition desde o Minecraft 1.20.5 | Eles se conectam ao segundo servidor e depois voltam |

## Reiniciar o Calcite {#restart-calcite}

Digite isto no console do servidor, ou `/restart` no jogo como operador de nível 4:

```text
restart
```

O novo processo do servidor inicia enquanto o antigo ainda está rodando. Quando o novo está pronto, o antigo salva o mundo e entrega a ele as conexões dos jogadores. Ninguém é desconectado nem vê uma tela de carregamento. Com dois jogadores em um mundo pequeno, a pausa [levou 0,14 segundo](../hosting.md#how-long-it-takes). Ela demora mais quando há mais para salvar.

Os jogadores podem notar que:

- um baú ou outra tela aberta se fecha;
- quem estava comendo ou puxando um arco precisa começar de novo.

Se o novo processo não conseguir iniciar, o antigo continua rodando com todo mundo conectado, e o console diz o motivo.

### Atualizar sem expulsar ninguém {#update-without-kicking-anyone}

`update` instala a versão mais nova do Calcite e a inicia do mesmo jeito:

```text
update
```

Com uma nova versão do Minecraft é diferente. `upgrade` passa o servidor para ela, e os jogadores também precisam dessa versão, então têm que entrar de novo.

### Reiniciar em um horário fixo {#restart-at-a-set-time}

Se o Calcite foi [instalado como serviço no Linux](start.md#install-it-with-one-command), rode `crontab -e` e adicione esta linha para reiniciá-lo todo dia às 5 da manhã:

```text
0 5 * * * ~/calcite/manage console restart
```

Se o servidor foi instalado como root, use `sudo crontab -e` e `/usr/local/bin/calcite console restart`. No Docker, com um contêiner chamado `calcite`:

```text
0 5 * * * docker kill --signal USR2 calcite
```

No Pterodactyl ou no Pelican, crie um agendamento que envie o comando `restart`.

Estas opções param o servidor antes, então desconectam todo mundo: `~/calcite/manage restart`, `systemctl restart`, `docker restart` e o botão de reiniciar do painel.

### Avisar os jogadores {#tell-players-about-it}

Os jogadores não são avisados de um reinício, a menos que você coloque isto em `calcite.properties`:

```properties
restart-messages=true
```

Aí eles veem "Reiniciando… já voltamos" acima da hotbar e, depois, "De volta! (o reinício levou 312 ms)". Você pode [mudar os dois textos](../hosting.md#hot-restart-settings).

### Quando os jogadores precisam entrar de novo mesmo assim {#when-players-still-have-to-join-again}

- No Windows, `restart` para o servidor e o inicia de novo.
- Quem ainda está fazendo login na hora do reinício precisa tentar outra vez.
- Algumas configurações e plugins exigem que o servidor pare antes, como `record-inputs` ou um plugin que armazena o mundo. Veja [Reinícios que param o servidor antes](../hosting.md#restarts-that-stop-first).

Depois que você adiciona um plugin com blocos ou itens novos, ou um pacote de dados que muda biomas, os jogadores veem uma tela de carregamento por um momento, mas continuam conectados.

## Usar um proxy e um segundo servidor {#use-a-proxy-and-a-second-server}

Os jogadores se conectam ao proxy, e ele pode movê-los entre servidores. Você precisa de um segundo servidor que fique rodando enquanto o primeiro reinicia. Um mundo vazio basta.

1. Coloque o [Velocity](https://docs.papermc.io/velocity/getting-started/) na frente do seu servidor. A documentação dele diz [com quais servidores ele funciona](https://docs.papermc.io/velocity/server-compatibility/) e de quais mods o Fabric e o Forge precisam. Para o Calcite, veja [Atrás de um proxy](proxies.md).
2. Liste os dois servidores em `velocity.toml`. Quando alguém entra ou é expulso de um servidor, o Velocity tenta os que estão em `try`, nessa ordem:

   ```toml
   [servers]
   survival = "127.0.0.1:30066"
   lobby = "127.0.0.1:30067"

   try = ["survival", "lobby"]
   ```

3. Antes do reinício, digite `send all lobby` no console do Velocity. Quem ainda estiver no `survival` quando ele parar também vai para o `lobby`.
4. Reinicie o servidor. Quando ele voltar, digite `send all survival`.

## Usar `/transfer` e um segundo servidor {#use-transfer-and-a-second-server}

Sem um proxy, `/transfer` pode mandar os jogadores para outro servidor. Eles precisam conseguir acessar os dois endereços.

1. Defina `accepts-transfers=true` no `server.properties` dos dois servidores e reinicie-os uma vez.
2. Antes do reinício, digite isto no console do primeiro servidor, com o endereço e a porta do segundo:

   ```text
   transfer lobby.example.com 25565 @a
   ```

3. Reinicie o primeiro servidor. Quando ele voltar, mande todo mundo de volta pelo console do segundo:

   ```text
   transfer play.example.com 25565 @a
   ```

## Mudanças que não precisam de reinício {#changes-that-dont-need-a-restart}

| O que você mudou | Digite isto em vez de reiniciar |
| --- | --- |
| Receitas, tabelas de saque, funções ou progressos de um pacote de dados | `reload`, ou `minecraft:reload` no Paper |
| `whitelist.json` | `whitelist reload` |
| Um plugin do Calcite | `plugin update <id>` ou [`plugin reload <id>`](../plugins/reloading.md). O servidor avisa se mesmo assim for preciso reiniciar |
