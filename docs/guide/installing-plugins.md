---
title: Installing plugins
description: Find, install, update, remove and roll back plugins with /plugin.
---

# Installing plugins

`/plugin` installs plugins from the [plugin store](https://calcitemc.com/plugins) and keeps them up to date. Only server owners (permission level 4) and the console can use it. If `/plugin list` is an unknown command on your server, run `/update` first.

## Commands

| Command | What it does |
| --- | --- |
| `/plugin list`, or `/plugin` | Lists the installed plugins: their versions, which have an update, which are no longer in the store, and what waits for a restart |
| `/plugin browse [<page>]` | Lists the plugins in the store |
| `/plugin search <words>` | Searches the store. Put `--page 2` at the end for the next page |
| `/plugin info <id>` | Shows a plugin's creator and versions, what it works with, what it needs and what it asks for |
| `/plugin install <id>[@<version>]` | Installs a plugin, in its newest version for your server unless you name one |
| `/plugin update check` | Lists the updates there are |
| `/plugin update <id>`, `/plugin update all` | Updates one plugin, or all of them |
| `/plugin remove <id> [--data]` | Removes a plugin. Its data stays unless you add `--data` |
| `/plugin rollback` | Says what undoing the last change does. `/plugin rollback confirm` does it |
| `/plugin reload <id>`, `/plugin reload all` | Loads a plugin's file again while the server runs ([Reloading](../plugins/reloading.md)) |

In chat, a plugin's name shows more about it, and the title of that answer opens its page in the store. The button at the right does the next step. A button that changes the server only puts its command in your chat box, so nothing happens until you send it.

From RCON, the answers go to the server's log. RCON can install, update, remove or roll back plugins only with `restart-into-from-rcon=true`.

## What needs a restart

| Change | When it takes effect |
| --- | --- |
| Install | At the next restart |
| Update | At once where the plugin can be reloaded. Otherwise the old version runs until the next restart, and the server says why |
| Remove | At the next restart. The plugin runs until then |
| Rollback | At once. The server restarts and disconnects everyone |

Only a rollback restarts the server by itself. For the others, use `/restart` when it suits you. On Linux and macOS your players stay connected through it.

## Before you install

- **Other plugins it needs** are installed with it, in versions that work together, and named first. If there are no versions that fit your server and each other, nothing is installed.
- **What it asks for** is named before the file is put in. An update names only what the version you have didn't ask for.
- **A version that needs a newer Calcite** isn't installed. The server says so, and takes the newest version yours can use if there is one. Use `/update` to get a newer Calcite.
- **With `require-trusted-plugins=true`**, the server says if the plugin won't load until you add it to `trusted-plugins`, or which capabilities you have to grant it. See [Plugins](configuration.md#plugins).

Everything comes from the official store. The server checks the store's signature and the file's SHA-256 before it puts a plugin in, and there's no way to skip that. If you've set a [plugin directory](configuration.md#the-plugin-directory) of your own, `/plugin` doesn't install from it. Use `/update --plugins` instead.

During a longer download, the console says how far it is every 10 seconds, and a player who ran the command sees it above the hotbar. If you use `/restart` meanwhile, the server says that it waits for the plugin, and restarts once the change is done.

## Removing a plugin

A plugin that another one needs can't be removed before that one is.

`/plugin remove <id>` keeps the plugin's settings in `plugins/<id>/` and its data in `plugins-data/<id>/`, so they're there if you install it again. With `--data` they're deleted too. A plugin that's running would write its data again, so run the command once more with `--data` after the restart. Some plugins, such as those made from Java ones, have another folder in `plugins/` too, which the console names when they get it. `--data` deletes that as well, unless another plugin uses it. If its name isn't the plugin's ID, whatever the case of the letters, it also stays if it had files before.

`/plugin` removes `.calcite` files. If the plugin is a folder, a link or a loose library, remove it yourself.

## Backups and rollback

Before each install, update and removal, the server copies `plugins/` and `plugins-data/` to a new folder in `backups/` and tells you where it is. If that fails, nothing changes.

`/plugin rollback confirm` puts both folders back as they were before the last change, so data your plugins saved since then goes back too. What was there is kept in `backups/plugins-replaced-<time>/`. Only the last change can be undone this way. `/update rollback` does the same if a plugin change was the last thing you did, and leaves Calcite's version as it is. If you've updated only Calcite since, it puts Calcite back and leaves the plugins.

If a plugin doesn't load after a restart, the server starts without it and the log says why. Use `/plugin rollback` to get the old version back.

If a plugin generates part of your world, the server doesn't start without it, or with a version that doesn't go on from the old one. The log says how to go on. See [World generation](../plugins/worldgen.md).

The server doesn't delete old backups.

## Updating Calcite and plugins together

`/update --plugins` updates Calcite and every plugin. If there's a new build of Calcite, the server restarts into it. If only plugins have updates, it works as `/plugin update all` and doesn't restart. Automatic updates never touch plugins.
