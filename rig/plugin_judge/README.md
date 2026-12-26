# Judging any plugin

Plays plugins nobody has looked at on Paper, plays the same on any other server, and says whether that did the same (CAL-2921). It's one program, [`src/rig/plugin_judge.calx`](../../src/rig/plugin_judge.calx). Paper, the plugins and the recordings stay out of the repository.

| File | What it is |
| --- | --- |
| [`scout.calx`](../../src/rig/judge/scout.calx) | The player. Finds out what a plugin has, tries it, and writes each step to the plan |
| [`stage.calx`](../../src/rig/judge/stage.calx) | Does one step of a plan on a running server and waits for it to be over |
| [`client.calx`](../../src/rig/judge/client.calx), [`decode.calx`](../../src/rig/judge/decode.calx) | A bot, and what it writes down of each packet |
| [`files.calx`](../../src/rig/judge/files.calx) | What's in the server's folder, with SQLite databases as their tables |
| [`jar.calx`](../../src/rig/judge/jar.calx) | What a jar's `plugin.yml` or `paper-plugin.yml` says |
| [`server.calx`](../../src/rig/judge/server.calx) | A fresh server's folder and Paper's command |
| [`box.calx`](../../src/rig/judge/box.calx), [`wall.calx`](../../src/rig/judge/wall.calx) | The sandbox, and a check of it |
| [`mirror.calx`](../../src/rig/judge/mirror.calx) | The libraries plugins download as they start, fetched beforehand |
| [`settings.calx`](../../src/rig/judge/settings.calx) | What to turn on in a plugin's settings for one more start |
| [`look.calx`](../../src/rig/judge/look.calx), [`compare.calx`](../../src/rig/judge/compare.calx) | How texts and items look to a player, and the comparison |

## Run it

Build it first:

```sh
calx build --release src/rig/plugin_judge.calx -o plugin_judge
```

Record a plugin, or every jar in a folder, on Paper:

```sh
plugin_judge record --paper PAPER --out REC SetHome.jar
plugin_judge record --paper PAPER --out REC --needs LIBRARIES PLUGINS
```

- `PAPER` is a folder with `paper.jar` that Paper has been started in once, so its libraries and Mojang's jar are there. `java -Dpaperclip.patchonly=true -jar paper.jar` does that and nothing more.
- A plugin gets the plugins it depends on if they're among the jars given or in `--needs`. Those are only there for it: their own commands and settings aren't tried. LuckPerms gets two ranks with a prefix, and with WorldEdit an area is marked, so what reads them has something to read. `--together` plays all the jars given as one.
- The first recording is always `no-plugin`, which the others are measured against.

See which plugins work on Paper at all, before the recordings:

```sh
plugin_judge start --paper PAPER --out STARTS --needs LIBRARIES PLUGINS
```

It starts Paper with each plugin once and stops it again. `STARTS/NAME/start.json` says `enabled`, `not enabled` or `not loaded`, with the lines that say why, and `play.jsonl` has the whole log and each place it tried to reach.

Plugins that download libraries as they start need them fetched beforehand:

```sh
plugin_judge libraries --paper PAPER --out LIBS PLUGINS
plugin_judge record --paper PAPER --out REC --libraries LIBS/libraries PLUGINS
```

The plugin starts in the sandbox, where a mirror answers for the Maven repositories and writes down what it's asked for. Once the server has stopped, those files are fetched, and the plugin starts again until it asks for nothing new. Only what's named as Maven names a library's files is fetched, and only from the repositories in `mirror.calx` and those given with `--repository HOST`. `LIBS/fetched.txt` has each file with its SHA-256, `absent.txt` what a repository didn't have, and `refused.txt` what else was asked for. It needs `openssl` and Java's `keytool`.

A plugin that downloads its libraries again at every start needs the mirror while it's recorded too. `--mirror LIBS` turns it on. It has only what was fetched before, so there's still no network.

Then play the same on another server:

```sh
plugin_judge check --recorded REC --out CHECKED --plugins CONVERTED --minecraft REC_JAR -- /path/to/calcite --nogui
```

- `CONVERTED` has a file or folder for each plugin, with the plugin's name or its jar's, whatever the ending. What a plugin needs may be in one file with it, as the converter makes of several jars. For Paper itself, it's the folder with the jars.
- After `--` comes any server's command. It's run in the server's folder and has to read its console from standard input, take its port from `server.properties` and print `Done (` when it's ready. Files the command names are shown to it.
- `--minecraft` is Mojang's server jar, which `PAPER/cache` has. `--paper PAPER` finds it there.
- `--with DIR` puts a folder's files into each new server's folder. Calcite needs Minecraft's data that way, at `cache/vanilla-26.4.1.data`, as it can't download it in the sandbox.

`plugin_judge compare --recorded REC --out CHECKED` compares again without playing.

For Calcite, convert each jar into `CONVERTED` first, with the converter of the commit the server is built from. A server that's older than an event a plugin listens to doesn't load it:

```sh
calx tools/jar2calcite.calx SetHome.jar CONVERTED/SetHome.calcite
```

The converter says what name the plugin has on Calcite and what it asks for. `DIR` needs a `plugins/capabilities.toml` that grants it that:

```toml
[plugins.sethome]
grant = ["events", "commands", "world_write", "whole_world", "hold_tick", "data_folder"]
```

With `--hot`, the first restart in the plan is Calcite's hot one: both players stay on the server while a new process takes it over. Paper has nothing like it, so in those steps only errors count, and that each plugin says it's disabled. What comes after is compared with Paper after a stop and a start, so a plugin has to have kept the same things. Use an `--out` of its own for it.

Both save what they have after each plugin and skip what's done when they're started again; `--again` does it once more. `--only NAME` picks one, `--minutes` is the most a play may take (30) and `--keep` keeps the server's folder. `--before SCRIPT` is run before each server starts, for a machine others use too: it can wait until there's room.

## What it plays

Two bots, Ann and Bob, on a flat world where nothing spawns, grows or moves by itself. Ann is an operator.

1. The server starts, writes its first files, and both join.
2. Ordinary play: walking, jumping, sneaking, running, chat (also the same twice, an address and capitals), a private message, a command that isn't there, breaking and placing blocks, chests, crafting, an anvil, dropping and picking up, eating, doors, levers, plates, beds, using a hand on each other, fighting, falling, dying, a husk, a mooshroom, an armor stand, a boat, game modes, the Nether, the End, experience, effects, weather, night, leaving and coming back. Then a fight with Ann as an ordinary player, as plugins let operators off much: hits, a message and a run in the middle of it, Bob leaving and coming back, a while without a fight, and a death.
3. What the plugin's settings name as a tool or an item is used in the air, swung, and used to mark an area from corner to corner. Bob digs in that area.
4. Every command in the plugin's file and in what the server sends the players: alone, with `help`, a player's name, a number, a word and too many words, by Ann, by Bob and from the console, and with what completion offers, four words deep. An offer that ends in `:` or `=` gets a value behind it. A command that a usage text, a clickable text or a configuration file names is tried too. A request Bob gets, or a command that has to be confirmed, is answered at once.
5. A menu that opens has each of its slots clicked, left, right and with shift, three menus deep. A question in chat is answered with the word it asks for, a word, a number and `cancel`. An item a plugin gives is used, swung and dropped, and a creature that appears is greeted and hit.
6. Ordinary play again, in short, then the commands that delete, reload or turn off.
7. The commands that make something once more, some of them from another place, a restart, and the commands that did something.
8. Another start with other settings, if the plugin has any to turn on: up to 40 lines of the YAML files it wrote at its first start. What's `enabled: false` or the like becomes `true`, a setting whose comment names its values (`none | kill | commands`) gets another of them, and an example in comments becomes a setting where the file still reads and keeps what it had. What leads out of the server, such as a database, a web hook or an update check, stays off. New commands are tried, those that did something come once more, and so does a short ordinary play. Then the last stop.

The first play on Paper decides the steps and writes them to `plan.jsonl`. The second play on Paper and every other server's follow that file. A step is over once nothing has come for a while in the server's own ticks, and never sooner than it was on Paper. A word a server made up, such as the number in `/mv confirm 293` or a random ID in a clickable text, stands behind the command in the plan. A later play types the one it's given then.

## What it keeps

`REC/NAME/` has `plan.jsonl`, `about.json`, `paper-1/` and `paper-2/`, and `noise.txt` with what differs between Paper's own two plays. Each play has:

- `play.jsonl`: a JSON object a line, with its `step`. `do` is what the judge did, `log` a line of the console, `packet` one a bot was sent, `see` something that looks different after the step than before it (`inventory 36`, `menu`, `entity Ann at`), `network` a place the server tried to reach, `trouble` something a bot couldn't do.
- `files-first.jsonl`, `files-between.jsonl` and `files-last.jsonl`: every file in the server's folder after the first start, at the restart and at the end.

`CHECKED/NAME/` has the same for the other server, with `result.txt` and `result.json`. `CHECKED/summary.txt` and `summary.json` have every plugin: `same`, `differs`, `fails on Paper`, `not there`. Beside that is how many steps were the same, meant and different. Where a server tried to reach is told for the whole play and is in none of the steps.

## What counts

Paper's two plays decide it. What's in both has to come from the other server, in the same step or two away. Where the two differ in part of a text, any text with the same rest will do, and what only one of them has may come or not. What comes again and again, such as particles and the action bar, has to come but not as often: a play keeps the same particles three times a step.

Where Paper's own two plays differ in what the log, the world around a player, a player's place or a file is like, as in a world made from a random seed, another server may have something else again. That's listed under the result as not counted. So is a text that's the same but for a count of seconds that's three off at most, since a cooldown runs by the clock, and a countdown on show, such as a boss bar's, that stood elsewhere as the step ended. Anything else a plugin says and shows counts.

What a converted plugin does otherwise on purpose is `meant` and doesn't make a plugin differ. Each such difference is listed under the heading it has in the converter's `DIFFERENCES.md`. So far that's one: bStats and FastStats are off, with their notice in the log, their files and the addresses they reach. `meant` in `compare.calx` has the rule for each heading.

It leaves out times, dates, random IDs, entity IDs, ports and durations, the order of what isn't chat or a title, how a text is put together when it looks the same, and a plugin's name in front of a line of the log, once or twice. A line that says a plugin held the server up is listed as not counted, since how long something takes is the machine's doing. What the other server does differently in `no-plugin` isn't held against a plugin, whichever of the two players it happens to, nor are the lines each server's log has without plugins, nor the jars in a plugin's folder, which are its libraries.

## The sandbox

Plugins are other people's code, so on Linux every server runs shut in:

- **Network**: a namespace with only a loopback. Each address there is leads back to it and refuses, so a plugin fails at once, and the judge writes down what it tried and which names it looked up.
- **Files**: the server sees `/usr`, Java, its own folder and what it's shown, read-only. Not `/home`, `/etc`, `/run`, `/var` or `/tmp`.
- **Rights**: its user is one of the subordinate IDs and owns nothing outside that folder. It has no capabilities, can't get any, can't make namespaces, and a filter refuses the system calls that escapes use.
- **Limits**: 5 GB of memory, 1500 tasks and a low CPU weight for the judge and its server together. When the judge ends, however it does, the server does too.

A jar is refused where there's no sandbox. `plugin_judge wall --out DIR` starts a program in the box that tries to get out in each of these ways, and fails if one works.

It needs `bwrap`, `unshare`, `systemd-run`, `ip` and an entry for the user in `/etc/subuid` and `/etc/subgid`.

## What it doesn't reach

- Plugins that need something from the network other than a library, such as a licence check. They're marked `fails on Paper`.
- Settings other than the plugin's own defaults, what its files have turned off and the examples in them.
- Permissions that nobody has by default, not even an operator.
- What a plugin does after more time than a step waits, such as an hour's interest.
- What's in the chunks of a world a plugin made. Its files are listed, its blocks aren't compared.
- H2 databases, which are compared by their hash, and what a plugin keeps in a player's file.
- Going through a portal, explosions, advancements and signs that need a word only the plugin's guide has.
- A resource pack that's declined. The bots accept each one.
- Plugin messages on a channel the server doesn't name, other than `bungeecord:main`.
