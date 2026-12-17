# Calcite media

Assets hosted for pull requests, issues, benchmarks, and posts, kept off `main`.

## Layout

```text
charts/
  tick/        server tick MSPT, entities, mobs, redstone, block entities
  worldgen/    chunk generation, pregen throughput, Terralith/C2ME suites
  storage/     Anvil chunk I/O, region files, saves, rescue journal
  memory/      RSS, heap retention, caches, allocations
  startup/     boot time, hot-restart freeze and pre-flush
  network/     packet encoding, join latency, chunk streaming, swarms
  light/       lighting engine benchmarks
  other/       cross-cutting charts that do not fit one subsystem
screenshots/
  console/     terminal and dashboard captures
  site/        website screenshots
  game/        in-game screenshots
posts/         social and release graphics, source assets and templates
```

For Minecraft updates, use the [release disk kit and finished artwork log](posts/cal-2439-update-disks/). Read the [art direction and review checklist](posts/cal-2439-update-disks/AGENTS.md) before starting a disk.

## Naming

- Place files inside a short lowercase kebab-case slug folder (2-4 words, no slashes), prefixed with the Acta card ID when one exists (for example `charts/storage/cal-72-chunk-io/`). Never place raw branch folders at the root of this branch.
- Render light and dark chart pairs (`<name>.png` and `<name>-dark.png`) with `cd site && bun run chart -- spec.json --both --out <name>.png`.
- Publish files from `main` with:

```sh
calx tools/publish_media.calx --area storage --slug cal-72-chunk-io chunk-io.png chunk-io-dark.png
```

## Embedding in PRs

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ellipog/calcite/media/charts/<area>/<slug>/<name>-dark.png">
  <img alt="Chart description" src="https://raw.githubusercontent.com/ellipog/calcite/media/charts/<area>/<slug>/<name>.png" width="900">
</picture>
```
