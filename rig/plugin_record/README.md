# Recording two plugins

Two bots, Ann and Bob, try the SetHome and JustTPA plugins on a server and write down what it sends them. Run on Paper, that's what a converted plugin has to do on Calcite (CAL-2839). Paper, the plugins and the recordings stay out of the repository.

| File | What it is |
| --- | --- |
| [`src/rig/plugin_bots.calx`](../../src/rig/plugin_bots.calx) | The bots. They take a host, a port and a scenario, and know nothing else of the server |
| [`record.calx`](record.calx) | Starts a server in new folders, has the bots play on it, and keeps the packets, the logs and the plugins' files |
| [`files/`](files/) | The configuration files the servers are given |

## Run it

```sh
calx rig/plugin_record/record.calx --plugins DIR --work DIR --out DIR -- SERVER [ARGUMENT]...
```

- `--plugins` holds one file for each plugin, whose name starts with `SetHome` or `JustTPA`.
- `--work` and `--out` are new folders, for the servers and for what's recorded.
- After `--` comes the server's command. It's run in the server's folder, and has to read its console from standard input, print `Done (` when it's ready and write `logs/latest.log`.
- `--only FOLDER` records one of the folders below, and can be given more than once. `--runs 1` records them once, not twice.

It takes about 20 minutes for each run on Paper, one server at a time.

| Folder | Plugins | Starts |
| --- | --- | --- |
| `sethome` | SetHome | `sethome`, then a restart and `sethome-restart` |
| `sethome-wait` | SetHome, with a wait of 3 seconds and homes from before | `sethome-wait` |
| `justtpa-offline` | JustTPA, with nothing configured | Two starts nobody joins |
| `justtpa` | JustTPA | `justtpa`, `justtpa-timeout` and `justtpa-wait`, each with its own `config.yml` |
| `both` | Both | The scenarios above, SetHome's before JustTPA's in each start |
| `probe` | JustTPA and `Probe.jar`, if there is one | `probe` |

## What it keeps

`raw/run-N/FOLDER/START/` in `--out` has:

- `packets-SCENARIO.jsonl`: what the bots did and were sent, a JSON object a line. `step` is its step, numbered in order. A line with `do` is what a bot or the console did. The rest are packets, with the `bot`, the `ms` since the step began and the packet's fields. A text is there twice, as JSON in `component` and as it was sent in `nbt`.
- `console.jsonl`: the server's output, each line with the step it came in.
- `stdout.log` and `server.log`: the same output as it came, and the server's own log file.
- `plugins/`: the plugins' folders after the stop.
- `first-config/`: the configuration files the server wrote, after the first start only. In every folder but `justtpa-offline` it was given a `config/paper-global.yml` first.

`clean/` has the same files with the times, ports, entity IDs, sound seeds and the like replaced by a word. Two players' packets have no set order between them, so in each step Ann's come before Bob's. What the server says of the network it can't reach is left out. `differences.txt` compares the first two runs' `clean/`.

## The bots alone

```sh
calx src/rig/plugin_bots.calx 127.0.0.1 25565 sethome --out packets.jsonl
```

Some steps need the server's console or another configuration file. The bots print `console: op Ann` or `put: justtpa/reloaded.yml` and wait for Enter. The second is a file of [`files/`](files/), to be put at `plugins/JustTPA/config.yml`.

The server needs `online-mode=false`, `white-list=false` and `allow-flight=true`, a flat world, and no limit on how soon a player may join again. `record.calx` sets all of it, and starts with `gamerule respawn_radius 0`, `spawn_mobs false` and `advance_weather false`.

## Paper

These are the files the recordings of 2026-12-22 were made with.

| File | From | SHA-256 |
| --- | --- | --- |
| Paper 26.4.1, build 83 | [PaperMC's API](https://fill.papermc.io/v3/projects/paper/versions/26.4.1/builds/83) | `ae8dee266402b69e05b4487ad6ffc184353ff190856be009f80e39af1892143e` |
| `SetHome.jar`, 6.3 | [Modrinth](https://cdn.modrinth.com/data/1apsbntF/versions/O0IwFbmQ/sethome-6.3-SNAPSHOT.jar) | `6c5fc74bd328d428ed653255b77ac2f1c0e6506d528ed39b8140723e9d6c7e0c` |
| `JustTPA.jar`, 20260625-0111 | [Modrinth](https://cdn.modrinth.com/data/GM9AuKjX/versions/5hfMKnoW/just-tpa-20260625-0111.jar) | `a8ef376f9c598ae8af3b81bbe0c0e6e5b0e9c72dc4cbba2a3d6614d0ea452d78` |

Paper fetches Minecraft's server the first time. Have it do that and nothing more, in a folder of its own:

```sh
java -Dpaperclip.patchonly=true -jar paper.jar
```

The plugins are other people's code, so start Paper from a script that shows it only its own folders. On Linux, [bubblewrap](https://github.com/containers/bubblewrap) does it. Here `PAPER` is the folder Paper was started in, and `WORK` the new folder for the servers, both as absolute paths:

```sh
#!/bin/sh
exec bwrap --ro-bind /usr /usr --symlink usr/bin /bin --symlink usr/lib /lib --symlink usr/lib /lib64 \
  --ro-bind /etc /etc --proc /proc --dev /dev --tmpfs /tmp --ro-bind PAPER PAPER --bind WORK WORK \
  --unshare-pid --clearenv --setenv HOME /tmp --setenv PATH /usr/bin --setenv LANG C.UTF-8 \
  java -Xms512M -Xmx1536M -DbundlerRepoDir=PAPER -jar PAPER/paper.jar nogui
```

Then record with no network for the server or the bots, so nothing reaches bStats or Modrinth. bStats is off as well, by [`files/bstats.yml`](files/bstats.yml). `WORK` has to be there first:

```sh
bwrap --unshare-net --dev-bind / / --die-with-parent \
  calx rig/plugin_record/record.calx --plugins PLUGINS --work WORK/servers --out OUT -- /path/to/paper.sh
```

### The probe

Neither plugin has a command whose `onCommand` returns false, or one that nobody may use. A copy of SetHome's file with [`files/probe/plugin.yml`](files/probe/plugin.yml) in place of its own does, as the server gives a command nothing handles to the plugin's own `onCommand`:

```sh
cp PLUGINS/SetHome.jar PLUGINS/Probe.jar
zip -j PLUGINS/Probe.jar rig/plugin_record/files/probe/plugin.yml
```

With it there, the `probe` folder is recorded too. It also has JustTPA send the texts of [`files/justtpa/text-1.yml`](files/justtpa/text-1.yml) and [`text-2.yml`](files/justtpa/text-2.yml), which shows what `sendMessage(String)` does with colour codes, new lines and links.

## Calcite

It's the same command, with the converted plugins in `--plugins` and Calcite after `--`:

```sh
calx rig/plugin_record/record.calx --plugins CONVERTED --work WORK --out OUT -- /path/to/calcite
```

Then compare the two `clean/` folders:

```sh
diff -ru PAPER_OUT/clean/run-1 OUT/clean/run-1
```

The two servers' logs differ all through, so start with the `packets-*.jsonl` files and `plugins/`. These packets differ with no plugin at all:

- An unknown command's answer is one message with a line break in Paper, and vanilla's two in Calcite.
- Paper also tells the player who joins that they joined.
