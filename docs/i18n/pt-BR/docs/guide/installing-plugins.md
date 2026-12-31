---
title: Instalar plugins
description: Encontrar, instalar, atualizar, remover e reverter plugins com /plugin.
---

# Instalar plugins

`/plugin` instala plugins da [loja de plugins](https://calcitemc.com/plugins) e os mantém atualizados. Só os donos do servidor (nível de permissão 4) e o console podem usá-lo. Se `/plugin list` for um comando desconhecido no seu servidor, execute `/update` antes.

## Comandos {#commands}

| Comando | O que faz |
| --- | --- |
| `/plugin list` ou `/plugin` | Mostra os plugins instalados: suas versões, quais têm atualização, quais não estão mais na loja e o que espera um reinício |
| `/plugin browse [<page>]` | Mostra os plugins da loja |
| `/plugin search <words>` | Pesquisa na loja. Coloque `--page 2` no fim para ver a próxima página |
| `/plugin info <id>` | Mostra o criador e as versões de um plugin, com o que ele funciona, do que precisa e o que pede |
| `/plugin install <id>[@<version>]` | Instala um plugin na versão mais nova para o seu servidor, a menos que você indique outra |
| `/plugin update check` | Mostra as atualizações disponíveis |
| `/plugin update <id>`, `/plugin update all` | Atualiza um plugin ou todos |
| `/plugin remove <id> [--data]` | Remove um plugin. Os dados dele ficam, a menos que você coloque `--data` |
| `/plugin rollback` | Diz o que acontece ao desfazer a última mudança. `/plugin rollback confirm` desfaz |
| `/plugin reload <id>`, `/plugin reload all` | Carrega de novo o arquivo de um plugin com o servidor ligado ([Recarregamento](../plugins/reloading.md)) |

No chat, o nome de um plugin mostra mais sobre ele, e o título dessa resposta abre a página dele na loja. O botão à direita faz o próximo passo. Um botão que muda o servidor só coloca o comando na caixa de chat, então nada acontece até você enviar.

Pelo RCON, as respostas vão para o log do servidor. O RCON só pode instalar, atualizar, remover ou reverter plugins com `restart-into-from-rcon=true`.

## O que precisa de reinício {#what-needs-a-restart}

| Mudança | Quando passa a valer |
| --- | --- |
| Instalar | No próximo reinício |
| Atualizar | Na hora, se o plugin puder ser recarregado. Senão, a versão antiga continua até o próximo reinício, e o servidor diz por quê |
| Remover | No próximo reinício. O plugin continua rodando até lá |
| Reverter | Na hora. O servidor reinicia e desconecta todos |

Só uma reversão reinicia o servidor sozinha. Para o resto, use `/restart` quando for melhor para você. No Linux e no macOS, os jogadores continuam conectados.

## Antes de instalar {#before-you-install}

- **Os outros plugins de que ele precisa** são instalados junto, em versões compatíveis entre si, e citados antes. Se não houver versões que sirvam para o seu servidor e sejam compatíveis entre si, nada é instalado.
- **O que ele pede** é informado antes de o arquivo entrar. Em uma atualização, só é citado o que a sua versão não pedia.
- **Uma versão que precisa de um Calcite mais recente** não é instalada. O servidor avisa e usa a versão mais nova que o seu Calcite aceita, se houver uma. Use `/update` para ter um Calcite mais recente.
- **Com `require-trusted-plugins=true`**, o servidor avisa se o plugin não vai carregar até você colocá-lo em `trusted-plugins`, ou quais capacidades você precisa dar a ele. Veja [Plugins](configuration.md#plugins).

Tudo vem da loja oficial. O servidor confere a assinatura da loja e o SHA-256 do arquivo antes de colocar um plugin, e não dá para pular isso. Se você configurou um [diretório de plugins](configuration.md#the-plugin-directory) próprio, `/plugin` não instala dele. Use `/update --plugins`.

Se o download demorar, o console mostra o andamento a cada 10 segundos, e o jogador que usou o comando vê o andamento acima da hotbar. Se você usar `/restart` nesse meio-tempo, o servidor avisa que está esperando o plugin e reinicia quando a alteração terminar.

## Remover um plugin {#removing-a-plugin}

Um plugin de que outro precisa não pode ser removido antes desse outro.

`/plugin remove <id>` mantém as configurações do plugin em `plugins/<id>/` e os dados em `plugins-data/<id>/`, para que estejam lá se você o instalar de novo. Com `--data`, eles também são apagados. Um plugin em execução gravaria os dados de novo, então execute o comando mais uma vez com `--data` depois do reinício. Alguns plugins, como os convertidos de Java, também têm outra pasta em `plugins/`, que o console informa quando eles a recebem. `--data` também a apaga, a menos que outro plugin a use. Se o nome dela não for o ID do plugin, sem contar maiúsculas e minúsculas, ela também fica se já tinha arquivos antes.

`/plugin` remove arquivos `.calcite`. Se o plugin for uma pasta, um link ou uma biblioteca avulsa, remova você mesmo.

## Backups e reversão {#backups-and-rollback}

Antes de cada instalação, atualização e remoção, o servidor copia `plugins/` e `plugins-data/` para uma pasta nova em `backups/` e diz onde ela está. Se isso falhar, nada muda.

`/plugin rollback confirm` deixa as duas pastas como estavam antes da última mudança, então os dados que os plugins salvaram desde então também voltam. O que estava lá fica em `backups/plugins-replaced-<time>/`. Só a última mudança pode ser desfeita assim. `/update rollback` faz o mesmo se a última coisa que você fez foi mudar plugins, e deixa a versão do Calcite como está. Se depois você só atualizou o Calcite, ele reverte o Calcite e deixa os plugins como estão.

Se um plugin não carregar depois de um reinício, o servidor inicia sem ele e o log diz por quê. Use `/plugin rollback` para recuperar a versão antiga.

Se um plugin gera parte do seu mundo, o servidor não inicia sem ele nem com uma versão que não continue a anterior. O log diz como prosseguir. Veja [Geração de mundo](../plugins/worldgen.md).

O servidor não apaga backups antigos.

## Atualizar o Calcite e os plugins juntos {#updating-calcite-and-plugins-together}

`/update --plugins` atualiza o Calcite e todos os plugins. Se houver uma build nova do Calcite, o servidor reinicia com ela. Se só os plugins tiverem atualizações, funciona como `/plugin update all` e não reinicia. As atualizações automáticas nunca mexem nos plugins.
