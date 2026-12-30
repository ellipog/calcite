# Loading a new area with Calcite and Basalt

How long do you wait after asking a running server to keep 1,024 new chunks loaded?
We used the same four `forceload` commands in fresh Minecraft Java 26.4.1 worlds.
We also timed saving and stopping because the servers can defer work until then.

Each cell gives the median and the range of six runs in seconds, measured from
the first command. **Read across without adding the times.** Lower is faster.

| Release and storage | All loaded | Save confirmed | Server stopped |
| --- | ---: | ---: | ---: |
| Calcite 1.0.2 · Anvil | 1.26 (1.06–1.27) | 1.62 (1.43–1.67) | 1.81 (1.60–1.86) |
| Basalt 26.4.1.3 · Anvil | 4.00 (3.04–4.62) | 5.91 (4.94–6.36) | 7.32 (6.36–7.64) |
| Basalt 26.4.1.3 · BSW | 3.45 (2.83–4.08) | 3.85 (3.17–4.43) | 4.23 (3.48–4.94) |

[All 18 runs](results/basalt.json) are in milliseconds, rounded to the nearest
millisecond, in the same column order. Each array of three numbers is one run.
We set Calcite's chunk worker count to eight by hand. Basalt chose its own
thread count. BSW is Basalt's default format. We also ran Basalt with Anvil so
we could inspect both servers' chunks with the same reader.

We shared the test PC with other applications. They were busier during
Basalt's runs, which may have widened the gap. The last step below gives
the background CPU measurements.

## What the servers saved

After each clean exit we checked every requested coordinate. Both Anvil writers
saved 1,024 chunks marked `minecraft:full`. We decompressed the chunks and checked
their coordinates, data version 5141, section coverage from −4 through 19,
biome palettes and a mix of blocks including air and bedrock. For BSW we checked
the region headers, index checksums, storage ranges and occupancy for all 1,024
locations. We did not decode the BSW payloads.

The same request produced different amounts of work. Counting occupied slots
in the nine Overworld regions around the target (region coordinates 31 to 33 on
both axes) gave 3,364 on Calcite and 1,936 on Basalt in either format. This
includes the requested square and neighbors at potentially different stages.
Calcite's requested Anvil chunks included `SkyLight` and `Heightmaps`.
Basalt's lacked both tags. Those files alone cannot tell us what each server
computed in memory.

This measures a console task with no players. It cannot establish terrain
parity, pure generator throughput, tick times or how many players can join.
Keep these results separate from the [bulk generation runs](README.md#worldgen-benchmark).

## Choosing a server

[Basalt](https://basaltmc.org/) is a C++ server with built-in Java and
Bedrock cross-play. Its developers describe it as early in development.
Check [the Bedrock admission limits](https://basaltmc.org/docs/server/compatibility)
before enabling cross-play. Basalt runs [Lua](https://basaltmc.org/docs/server/lang-lua)
and WebAssembly plugins. [Shim](https://basaltmc.org/docs/server/bukkit-plugins)
can also run some Bukkit, Spigot and Paper plugins.
Calcite uses [its own plugin API](../docs/plugins/api/README.md) and offers
[Bedrock Bridge](https://calcitemc.com/plugins/bedrock) as a plugin. Check
the plugins you depend on separately. This run used neither plugins nor
Bedrock clients.

## Repeat the run

We tested on 29 December 2026 UTC on Windows 11 with a Ryzen 7 9800X3D.
Use the published Windows x64 builds and check the downloads against their SHA-256 digests.

| Release | Download | SHA-256 |
| --- | --- | --- |
| [Calcite 1.0.2](https://github.com/ellipog/calcite/releases/tag/v1.0.2) | `calcite-windows-x64.zip` | `457f3c4a4f6582f0cf5040560407e4390d4a4dce2fac21131597a137e91042d9` |
| [Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) | `BasaltServer-26.4.1.3-Windows-x64.exe` | `df5927606f977ddd3c9f0ed41a7784e314c44fa7729cc4a2e01dc15b60ab6a52` |

1. Run one process at a time at below-normal priority with the same eight
   logical processors (affinity `0x5555`). Start each in a fresh directory
   with the game data already cached. Keep startup and downloads outside the
   timer. Use Java Edition on loopback, no plugins, no players and no pause
   when empty. Use normal difficulty, structures enabled, view and simulation
   distances of 10 and Overworld seed `8500081009970950196`.
2. For Calcite use `chunk-workers=8`, `gpu-worldgen=off`, `sync-chunk-writes=true`
   and vanilla console output with the dashboard off. For Basalt keep automatic
   thread selection, disable Bedrock and use `region-format = "bsw"` or
   `region-format = "anvil"` in `config/worlds.toml`. Each configuration gets the same CPU
   allowance. The servers choose how to use it.
3. Wait for `Done`, confirm `seed`, wait two seconds, send `say startmark`
   and wait for its reply. Start a monotonic wall clock just before writing
   these four lines together to the console.

```text
forceload add 16384 16384 16624 16624
forceload add 16640 16384 16880 16624
forceload add 16384 16640 16624 16880
forceload add 16640 16640 16880 16880
```

4. The four confirmations only mean the chunks were marked. Wait 150 ms,
   then send one batch of 64 checks followed by `say rowend`. Use the
   following pseudocode to generate the checks. Coordinates are in blocks.

```text
for z in 0 through 31:
    for start in [0, 16]:
        line = "execute "
        for x in start through start + 15:
            line += "if loaded {16384 + 16*x} 70 {16384 + 16*z} "
        send(line + "run say rowyes{z}_{start}")
send("say rowend")
```

5. At each `rowend`, look for all 64 distinct success messages in that
   batch. If any are missing, wait another 150 ms and repeat the entire batch.
   Record **All loaded** at the first successful `rowend`. This is an upper
   bound that includes tick scheduling, polling and console response time.
6. Immediately send `save-all flush`. Record **Save confirmed** at
   `Saved the game`. This is a console acknowledgement, with no independent
   durability guarantee. Send `stop` and record **Server stopped** on clean
   process exit. Check the files afterwards.
7. Use all six orders, one per round. With C for Calcite, A for Basalt
   Anvil and B for Basalt BSW, the orders were CAB, BAC, ABC, CBA, BCA
   and ACB. The first entry for each server in the data file is from
   round one, and so on. Exclude setup trials and the interrupted series.
   The machine also had other applications running. We discarded a first
   attempt because background work alone exceeded the initial limit of
   four logical processors. For the new series we waited for builds to finish
   and for system CPU use to fall below 6.5 logical processors over 1.25 s
   before each launch. From the first command through save confirmation,
   we subtracted the server's CPU time from system busy time and divided by
   elapsed time. Two trials exceeded the limit of seven logical processors
   used by other work. We repeated both, one on Calcite and one on Basalt
   Anvil. Other work averaged 4.43 logical processors during Calcite runs,
   5.28 for Basalt Anvil and 4.87 for Basalt BSW.
