# World generation showcase

New Overworld chunks have granite ridges with seeded diorite seams. The plugin replaces the terrain stage. Biomes, structures and decoration still run as usual. Try it on a new test world so old chunks do not interrupt the ridges.

## Draw it

From the Calcite checkout's root, `calcite --render-generator plugins/samples/worldgen_showcase` draws a map of the ridges without a server. [Maps of worlds and generators](../../../docs/guide/maps.md) has the options.

## Package for WASM

From this directory, run `calx build --target wasm32 --release worldgen_showcase.calx -o plugin.wasm`. Stage the bundle with this layout:

```
worldgen_showcase/
  plugin.toml       # Copy of worldgen_showcase.toml
  plugin.wasm
```

Run `calcite --pack-plugin worldgen_showcase` on the staging folder and install the resulting `worldgen_showcase.calcite` in the server's `plugins/`.

## Package for native

Leave `plugin.wasm` out of these, or the server runs that instead.

With a library built for each system it runs on, as `native/linux-x64.so`, `native/windows-x64.dll` and so on, the bundle needs nothing more ([packaging](../../../docs/plugins/packaging.md#choose-the-target)). Calcite 1.0 and 1.1 don't let such a library generate terrain, later versions do.

Or have the server build it, from a bundle with the source:

```
worldgen_showcase/
  plugin.toml       # Copy of worldgen_showcase.toml
  src/
    calx.toml
    worldgen_showcase.calx
    ridge_section.calx
```

Pack and install it the same way. Set `compile-source-plugins=true`, list `worldgen_showcase` in `trusted-source-plugins`, and install the SDK at `plugins/sdk`. Leave the plugin out of `trusted-plugins`.

## Strict mode

With `require-trusted-plugins=true`, also grant `providers` in `plugins/capabilities.toml`:

```toml
[plugins.worldgen_showcase]
grant = ["providers"]
```
