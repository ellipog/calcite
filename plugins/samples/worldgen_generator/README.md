# Eroded highlands

A generator for the whole Overworld: continents and seas, mountain ranges worn down by simulated rain, caves, biomes, villages, streams and boulders. It also answers `/locate biome` and `/locate structure` and picks the spawn position. Use a new test world.

## Install

1. Put `calx.toml` and `worldgen_generator.calx` in `plugins/worldgen_generator/`, with `worldgen_generator.toml` beside them as `plugin.toml`.
2. Copy the SDK to `plugins/sdk` and set the `calcite` path in `calx.toml` to `../sdk`.
3. Set `compile-source-plugins=true` and `trusted-source-plugins=worldgen_generator` in `calcite.properties`. Leave the plugin out of `trusted-plugins`: a prebuilt native library can't generate terrain.
4. In `plugins/capabilities.toml`, give the chunks that erode new land more time:

```toml
[plugins.worldgen_generator]
worldgen-budget-ms = 5000
```

Use 20000 for the `extreme` preset as WASM, which also stops after 2 million instructions for each millisecond of budget.

With `require-trusted-plugins=true`, add `grant = ["events", "persistence", "providers"]` there.

For WASM, run `calx build --target wasm32 --release worldgen_generator.calx -o worldgen_generator.wasm`. Put the module in `plugins/` with `worldgen_generator.toml` beside it, in place of steps 1 to 3.

## Presets

Set `preset` in `plugins/worldgen_generator/config.toml` before the world is made. A world keeps the preset it was made with.

| Preset | Raindrops per tile |
| --- | --- |
| `performance` | None |
| `balanced` (default) | 12,000 |
| `realistic` | 40,000 |
| `extreme` | 150,000 |

Every preset has the same continents, ranges, biomes and villages for a seed. A tile takes about 4 ms without erosion and up to 180 ms on `extreme`, and the first chunk in new land can need four of them.

## How it works

- `Land` is what the seed alone decides: the height before erosion, and the biomes, which are worked out from it so that lookups are quick.
- Erosion runs on tiles of 129x129 points, 8 blocks apart, so each covers 1024x1024 blocks. Tiles start 512 blocks apart, and each fades into its neighbours, so there are no seams. Finished tiles and each chunk's heights are shared between workers with `worldgen_cache_put`.
- The terrain stage keeps the chunk's highest point with it. The features stage starts streams there, and a `chunk_load` handler logs new summits of 160 blocks and up.
- Villages are vanilla's structures, started by the plugin and fitted to its heights through the base height operation. Ores, trees and plants are vanilla's features for each biome.
