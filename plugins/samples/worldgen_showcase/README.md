# World generation showcase

New Overworld chunks have granite ridges with seeded diorite seams. The plugin replaces the terrain stage. Biomes, structures and decoration still run as usual. Try it on a new test world so old chunks do not interrupt the ridges.

## Package

From this directory, run `calx build --target wasm32 --release worldgen_showcase.calx -o plugin.wasm`. Stage the bundle with this layout:

```
worldgen_showcase/
  plugin.toml       # Copy of worldgen_showcase.toml
  plugin.wasm
  src/
    calx.toml
    worldgen_showcase.calx
    ridge_section.calx
```

Run `calcite --pack-plugin worldgen_showcase` on the staging folder and install the resulting `worldgen_showcase.calcite` in the server's `plugins/`.

For native use, enable `compile-source-plugins`, list `worldgen_showcase` in `trusted-source-plugins`, and install the SDK at `plugins/sdk`. Leave the plugin out of `trusted-plugins`. Calcite compiles the bundled source to a native library and enables its terrain worker table. For WASM instead, enable Wasmtime and list `worldgen_showcase` in `wasm-plugins`.

Grant `providers` in `plugins/capabilities.toml`:

```toml
[plugins.worldgen_showcase]
grant = ["providers"]
```
