---
title: Como montar um servidor de Create com plugins
description: Use o Create e plugins no mesmo servidor de Minecraft, com o Create Onward no Calcite para a 26.4.1, ou com o Arclight ou o NeoForge para a 1.21.1.
---

# Como montar um servidor de Create com plugins

O Create é um mod para NeoForge, que não carrega plugins de Paper, Spigot e Bukkit. Há três jeitos de ter os dois:

| Jeito | Minecraft | Plugins | O que os jogadores instalam |
| --- | --- | --- | --- |
| [Calcite com Create Onward](#calcite-with-create-onward) | 26.4.1 | Os do próprio Calcite | Fabric e Create Onward |
| [Arclight com Create](#arclight-with-create) | 1.21.1 | Bukkit e Spigot | NeoForge e Create |
| [NeoForge com Create, e mods no lugar de plugins](#mods-in-place-of-plugins) | 1.21.1 | Nenhum | NeoForge e Create |

Se você já tem um mundo com o Create ou quer os complementos dele, fique no NeoForge. Os complementos são mods, então o Calcite não os carrega.

## Calcite com Create Onward {#calcite-with-create-onward}

O [Create Onward](https://calcitemc.com/pt/plugins/create) é um port não oficial do Create 6.0.9. No Calcite ele é um plugin e roda ao lado dos outros. Ele tem as máquinas giratórias, esteiras, fluidos, máquinas móveis, trens, pacotes, schematics e redstone do Create. O port não é feito pela equipe do Create, que também não dá suporte a ele, então relate os problemas [ao Create Onward](https://github.com/ellipog/create-onward-calcite/issues).

### Preparar o servidor {#set-up-the-server}

1. [Instale o Calcite](start.md) no Linux, no Windows ou em um Mac com chip da Apple, e inicie-o.
2. Digite isto no console dele:

   ```text
   plugin install create
   ```

3. Instale os outros plugins que você quiser. `plugin browse` mostra o que há na [loja de plugins](https://calcitemc.com/pt/plugins):

   ```text
   plugin install calcentials
   ```

4. Digite `restart` e depois `plugin list` para ver se eles estão rodando.

### O que os jogadores instalam {#what-players-install}

1. O [Fabric Loader](https://fabricmc.net/use/) para o Minecraft 26.4.1.
2. O mod: baixe `create-onward-26.4.1-6.0.9-3.jar` do [lançamento mais recente](https://github.com/ellipog/create-onward/releases/latest) e coloque-o na pasta `mods`. Ele não precisa da Fabric API.
3. Abra o jogo. Na primeira vez, o mod baixa do GitHub as texturas, os modelos e os sons do Create, uns 35 MB, porque eles não podem ser distribuídos no arquivo do mod.

Jogadores sem o mod não conseguem entrar. Aparece um aviso com o mod de que eles precisam.

### Plugins para usar junto {#plugins-to-go-with-it}

Estes três carregaram junto com o Create Onward 1.0.1 no Calcite 1.0.0:

| Plugin | O que ele adiciona | Instale com |
| --- | --- | --- |
| [Calcentials](https://calcitemc.com/pt/plugins/calcentials) | Casas, warps, spawn, pedidos de teleporte, kits e uma economia | `plugin install calcentials` |
| [CalEdit](https://calcitemc.com/pt/plugins/caledit) | O essencial do WorldEdit: wand, set, replace, copy, paste, undo e schematics | `plugin install caledit` |
| [Universal Graves](https://calcitemc.com/pt/plugins/universal_graves) | Um túmulo que guarda seus itens e seu XP quando você morre | `plugin install universal_graves` |

Plugins feitos para Paper, Spigot ou Bukkit não carregam no Calcite.

### Bom saber {#good-to-know}

- As configurações ficam em `plugins/create/config.toml`. São as mesmas que o mod tem em `config/create/server.json`.
- Não abra um mundo feito com o Create para NeoForge. O que está dentro das máquinas pode se perder.
- Em um mundo que você já tem, o minério de zinco só aparece nos chunks criados depois que você instalou o Create Onward.
- As máquinas não mexem em lugares que outro plugin protege, como um terreno reivindicado.
- Com `restart`, os jogadores continuam conectados no Linux e no macOS, e no assento se estiverem em um trem. Veja [Como reiniciar um servidor de Minecraft sem expulsar os jogadores](restart-without-kicking.md).
- Faça backup do mundo antes de remover o plugin. Sem ele, os blocos e itens do Create somem.

## Arclight com Create {#arclight-with-create}

O [Arclight](https://github.com/IzzelAliz/Arclight) é um projeto separado que adiciona suporte a plugins do Bukkit a servidores NeoForge, Forge e Fabric. A versão estável mais recente dele para o Minecraft 1.21.1 é a 1.0.1, e o [Create](https://modrinth.com/mod/create) tem uma versão para a 1.21.1 no NeoForge.

1. Baixe o arquivo do NeoForge para a 1.21.1 nos [lançamentos do Arclight](https://github.com/IzzelAliz/Arclight/releases) e inicie-o uma vez.
2. Coloque o Create em `mods` e os plugins em `plugins`, e reinicie o servidor.

Não testamos o Create nele. Teste seus plugins primeiro em uma cópia do mundo, porque plugins não são feitos pensando nos blocos do Create.

## Mods no lugar de plugins {#mods-in-place-of-plugins}

Muitos plugins têm um mod que faz a mesma coisa. Estes têm uma versão para o NeoForge 1.21.1, e os jogadores não precisam instalá-los:

| Para | Mod |
| --- | --- |
| Permissões | [LuckPerms](https://modrinth.com/plugin/luckperms) |
| Editar o mundo | [WorldEdit](https://modrinth.com/plugin/worldedit) |
| Proteger terrenos | [Open Parties and Claims](https://modrinth.com/mod/open-parties-and-claims) |

Para o Minecraft 26.4.1 no Fabric, o Create Onward também tem um arquivo para o servidor, `create-onward-26.4.1-6.0.9-3-server.jar`, no [lançamento mais recente](https://github.com/ellipog/create-onward/releases/latest).
