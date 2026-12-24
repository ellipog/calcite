---
title: Maps of worlds and generators
description: Draw a saved world or a generator's terrain as a PNG, from above, cut through or in 3D, check that a generator makes the same chunks every time, and compare the pictures in CI.
---

# Maps of worlds and generators

Three commands show terrain without starting a server or the game:

| Command | What it does |
| --- | --- |
| `calcite --render WORLD` | Draws a saved world. |
| `calcite --render-generator PLUGIN` | Draws the terrain a plugin's generator makes. |
| `calcite --check-generator PLUGIN` | Makes the same chunks several times and says whether they came out the same. |

`vanilla` in place of `PLUGIN` is the game's own generator. Pictures are PNG files in the current folder unless `--out` says otherwise.

![A map of 512 × 512 blocks of vanilla terrain, seen from above](images/map.png)

```sh
./calcite --render-generator vanilla --seed 5
```

```text
Drew 1024 chunks of minecraft:overworld, from -256, -256 to 255, 255, into vanilla-blocks.png (512 × 512 pixels)
```

## Draw a saved world

Give the world's folder:

```sh
./calcite --render world
```

That's everything saved of the Overworld, from above with north at the top. It needs only the world: no EULA, no plugins and none of the game's files.

- **It draws what's saved.** If the server is running, run `save-all flush` in its console first. The world can stay open while it's drawn.
- **It only reads.** Chunks an older version saved are upgraded for the picture, and nothing in the world changes.
- **What can't be drawn is transparent:** chunks that aren't there or aren't finished, that can't be read, or that a newer version saved. The last two are counted in what it prints. A chunk the server is writing at that moment can be one of them, so draw it again if there are any.

## Draw a generator

`PLUGIN` is any of these:

- a finished `.calcite` file;
- a folder that `calcite --pack-plugin` takes;
- a `.wasm` file with its manifest beside it;
- the folder with the plugin's source.

```sh
./calcite --render-generator my_generator --seed 5 --area -512,-512,511,511
```

It's copied before it's loaded, so nothing in its folder changes. A plugin without WebAssembly is built from its source. That needs Calx, and the SDK where the plugin's `calx.toml` says, beside its folder or in `plugins/sdk`. The plugin's code then runs on your machine without a sandbox, so only name one you trust. As on a server, a native library that's already built can't generate terrain: see [World generation](../plugins/worldgen.md#when-it-runs).

The chunks are made as `/pregen` makes them, in a temporary folder that's removed afterwards. The game's data comes from the folder's `cache`, where a server puts it. If it isn't there, `eula=true` in `eula.txt` agrees to [Minecraft's EULA](https://aka.ms/MinecraftEULA) and lets it be downloaded.

## Options

`--render` and `--render-generator` take these:

| Option | What it does | Without it |
| --- | --- | --- |
| `--view blocks` | The highest block of each column. Slopes are shaded, and water is darker the deeper it is. | This view |
| `--view biomes` | One color for each biome. | |
| `--view heights` | The height of the ground: blue up to sea level, then green, yellow, brown and white. | |
| `--area X1,Z1,X2,Z2` | The blocks at two opposite corners. | Everything saved, or for a generator 512 × 512 blocks around 0, 0 |
| `--slice X1,Z1,X2,Z2` | Cuts through the ground along a line and shows it from the side. | A map from above |
| `--look YAW,PITCH` | Shows the blocks in 3D, seen from any side. [More options](#look-at-it-in-3d) go with it. | A map from above |
| `--y LOW,HIGH` | The lowest and highest block of a slice or a 3D picture. | All of the dimension's height |
| `--only BLOCKS` | Shows only [these blocks](#show-only-some-blocks). | Every block |
| `--without BLOCKS` | Leaves these blocks out. | Every block |
| `--dimension ID` | The dimension, such as `minecraft:the_nether`. | `minecraft:overworld` |
| `--scale N` | One pixel for each N × N blocks, up to 1024. | 1 |
| `--out FILE.png` | The picture's file. One that's there is replaced. | A new name, such as `world-the_nether-biomes.png` |

`--render-generator` also takes these:

| Option | What it does | Without it |
| --- | --- | --- |
| `--seed N` | The world seed, a number or text as in `server.properties`. | 0 |
| `--view density` | Draws a density function, which `--function` names. | |
| `--function ID` | The density function, such as `minecraft:overworld/final_density`. | |
| `--y N` | The height a density function is drawn at on a map. | 64 |

Each block has the color of its map color number, and each biome one of its own. They're Calcite's colors, not the game's. A block or biome from a plugin or a data pack gets a color made from its name, the same in every picture.

## Cut through the ground

A slice shows caves, overhangs and what the ground is made of. The line's first end is on the left:

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160
```

![A slice through 512 blocks of vanilla terrain, with caves below the ground](images/slice.png)

The line can go in any direction, and the picture is as wide as the line is long. Air is transparent. With `--view biomes`, a biome is paler where there's no block. `--view heights` and `--area` don't go with a slice.

## Look at a density function

Vanilla's generator, and data packs like Terralith, shape the ground with density functions: stone where the value is above 0, air or water where it's below. `--view density` draws one, brown above 0, blue below it and white at 0. This is the slice above:

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160 --view density --function minecraft:overworld/final_density
```

![The values of the final density function in the same slice, brown in the ground and blue in the air](images/density.png)

```text
Drew a slice of minecraft:overworld/final_density, from -256, 0 to 255, 0 and height -64 to 160, into vanilla-density-slice.png (512 × 225 pixels)
Its values go from -0.45833334 to 0.43309215: blue below 0, brown above 0, and white at 0
```

The colors are strongest at the value farthest from 0 in the picture, so two pictures can look the same with different values. The last line tells them apart.

## Look at it in 3D

`--look` shows the blocks in their real shapes. It takes a yaw and a pitch in degrees, the two numbers after "Facing" on the game's F3 screen: a yaw of 0 looks south, 90 west, 180 north and -90 east, and a pitch of 90 looks straight down.

```sh
./calcite --render-generator vanilla --seed 5 --area -128,-128,127,127 --look 45,30
```

![256 × 256 blocks of vanilla terrain in 3D, with caves and lakes in the sides where it's cut](images/3d.png)

On its own it gives an isometric picture with the whole area in it. These options go with it:

| Option | What it does | Without it |
| --- | --- | --- |
| `--fov DEGREES` | Draws it in perspective, with this many degrees from top to bottom, 1 to 170. | Isometric, or 70 with `--from` |
| `--from X,Y,Z` | Where the camera is. | Where everything fits |
| `--size W,H` | The picture's width and height in pixels. | 1280,960 |
| `--structures` | Draws a box around each structure, and one around each of its pieces. | No boxes |
| `--structure ID` | Shows one structure and nothing around it. | The whole area |

- **Each block has one color,** the one it has on a map, lighter on top than on its sides. There are no textures, light or shadows, and no mobs or other entities.
- **Water, glass, ice and slime are see-through,** as much where they're thick as where they're thin.
- **To see what's in the ground,** take the top off with `--y`, such as `--y -64,30`.
- **To move closer,** draw it with `--fov` first. That prints where the camera is, and `--from` takes a place from there on.
- **Other views:** `--view biomes` and `--view heights` color the same shapes. `--view density`, `--slice` and `--scale` don't go with `--look`.

`--structure` looks for the structure in the area, and takes the one nearest to the middle where there are several:

```sh
./calcite --render-generator vanilla --seed 5 --area 0,512,511,1023 --look 45,30 --structure minecraft:village_plains
```

![A plains village on its own in 3D, with its houses, paths and farms](images/village.png)

If there's none, it lists the structures that are there.

## Show only some blocks

`--only` and `--without` take blocks and block tags, with commas between them, on a map, in a slice and in 3D. A tag starts with `#`, and needs quotes, as most shells take the rest of the line for a comment. This shows where the diamonds are:

```sh
./calcite --render-generator vanilla --seed 5 --area -64,-64,63,63 --look 45,30 --only "#minecraft:diamond_ores"
```

For a saved world, tags need the game's data, which comes from the same place as for a generator. Tags that a world's data packs add aren't known.

## Check a generator

A generator has to make the same chunk each time, whatever order chunks are asked for in and however many threads make them. If it doesn't, two servers with the same seed get different worlds.

```sh
./calcite --check-generator my_generator --seed 5
```

```text
The same with --workers 1,4,8, and with --workers 8 in reverse order. Chunks: 1024 of minecraft:overworld, from -256, -256 to 255, 255
```

It makes the chunks on 1, 4 and 8 threads, then on 8 again in reverse order, and compares their blocks, biomes and entities with the first run's. `--workers 1,16` tries other numbers, up to 8 of them. It also takes `--seed`, `--area` and `--dimension`.

Where a chunk differs, it says which one and the first block or biome that isn't the same, and ends with status 1:

```text
Chunk 3, -2 isn't the same with --workers 4 as with --workers 1
The block at 51, 64, -27 was minecraft:granite and is now minecraft:diorite
```

The usual cause is state the plugin keeps between chunks, such as a counter or a random generator of its own. Use [`worldgen_seed()`](../plugins/worldgen.md#calls) instead.

One thing isn't checked. On a server with players, trees and ores are placed in the order chunks are asked for, as in vanilla, so where two chunks meet they can differ from one run to the next. The check places them as `/pregen` does, by position.

## Compare pictures in CI

The same chunks give the same file, byte for byte, so a picture kept in the plugin's repository shows when its terrain changes. Draw it with a fixed seed and area, commit it, and let CI draw it again over the old one:

```sh
set -e
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar xz
cd calcite
echo eula=true > eula.txt
./calcite --check-generator ../my_generator.calcite --seed 5
./calcite --render-generator ../my_generator.calcite --seed 5 --out ../maps/blocks.png
./calcite --render-generator ../my_generator.calcite --seed 5 --slice -256,0,255,0 --out ../maps/slice.png
cd ..
git diff --exit-code -- maps
```

It stops at the first command that fails, and `git diff` fails when a picture has changed. If the change is meant, commit the new pictures, and the pull request shows them next to the old ones.

- Keep the `cache` folder between runs, and the game's data is downloaded once.
- A newer Calcite or Minecraft version can change a picture too. Draw the pictures again when you move to one.
- To see where two pictures differ, use [ImageMagick](https://imagemagick.org): `compare before.png after.png difference.png`.

A picture shows only what's in sight in it. `--check-generator` compares every block, but only between its own runs, not between two versions of the plugin.

## Limits

- **Size:** 67,108,864 pixels, such as 8,192 × 8,192. A larger one is refused before anything is drawn. For a map or a slice the message names the smallest `--scale` that fits. In 3D, make `--size` smaller.
- **Chunks a generator makes:** 262,144, as many as 8,192 × 8,192 blocks have.
- **Memory:** a saved world drawn at the largest size takes about 700 MB. A generator takes about 600 MB for 1,024 chunks and about 1.1 GB for 16,384.
- **Time:** on an Intel Core i9-13900K with 32 threads, a map of a generator's 1,024 chunks takes under a second, one of 16,384 chunks 4.5 seconds, and the check of 1,024 chunks about 6 seconds.
- **In 3D:** 4,096 chunks, as many as 1,024 × 1,024 blocks have, in a picture of at most 16,384 pixels each way. On the same processor, 1,024 chunks take about 600 MB and 1.3 seconds, and 4,096 take about 900 MB and 2.5 seconds, or 1 GB and 10 seconds in the largest picture.

A command that can't do what it's asked says why and ends with status 1. Ctrl+C stops it, and it removes what it made.
