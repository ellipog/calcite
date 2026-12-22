# Mob AI and combat showcase

Overworld zombies look for pigs during sensing, then target, chase and attack them during their turn. If there is no pig in reach of their search, the plugin hands their AI on to the next provider or vanilla. Zombies take half the damage that remains after armor, enchantments and resistance.

## Package

From this directory, build both runtimes from the same source:

```sh
calx build --plugin --release mob_ai_showcase.calx
calx build --target wasm32 --release mob_ai_showcase.calx -o plugin.wasm
```

Copy `mob_ai_showcase.toml` to `plugin.toml` in a staging folder named `mob_ai_showcase`. Add `plugin.wasm` at its root and the native library at `native/<system>.<ext>`, for example `native/linux-x64.so`. Run `calcite --pack-plugin mob_ai_showcase` on that folder and install the resulting `mob_ai_showcase.calcite` in the server's `plugins/`.

By default the server runs the bundle's `plugin.wasm`. To run the native library instead, list `mob_ai_showcase` in `trusted-plugins`.

With `require-trusted-plugins=true`, either list it in `trusted-plugins`, or list it in `wasm-plugins` and grant `providers` in `plugins/capabilities.toml`:

```toml
[plugins.mob_ai_showcase]
grant = ["providers"]
```
