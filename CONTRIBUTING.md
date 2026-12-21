# Contributing

Issues, ideas and pull requests are welcome.

Contributions are licensed under the [MIT License](LICENSE), like the rest of Calcite. No CLA or sign-off is required. Calcite contains no Mojang code or assets.

Plugins aren't contributions to Calcite. They use the MIT plugin API, can have any license, and need nothing.

## Pull requests

- Use a short, imperative title. Squash-merged PR titles feed directly into the nightly changelog (`Optimize`, `Speed up`, `Cut` and `Reduce` group under Performance; `Add`, `Implement`, `Support` and `Upgrade` under Features; others under Fixes).
- Start `## Summary` with a short plain-English explanation of what changed for players, server operators or developers, without symbol names or file paths. Put the code-level breakdown (files, functions, vanilla classes/methods, decision IDs, packet/RNG counts) under `## Details`.
- Add or update tests for every behavior change, and run existing tests before opening a PR so nothing regresses.
- For performance changes (tick time, throughput, memory or startup), include a `## Performance` section with before/after measurements and an embedded chart in Calcite's site style rendered with `cd site && bun run chart`. Host chart PNGs on the `media` branch under `charts/<area>/<slug>/` (using `calx tools/publish_media.calx`, or on your fork's `media` branch, or attach them directly to the PR on GitHub); never commit PR chart PNGs to `main`. Ready PRs with `## Performance` (or `## Benchmark(s)`) fail `PR standards` CI without an embedded image, and links to `ellipog/calcite`'s `media` branch must follow the organized layout below.
- List the checks you ran (and anything you didn't run, such as the Java oracle rig) in the PR description.
- Keep all seven supported languages (`en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`) in sync whenever you add or change Calcite commands, in-game messages, Calcite-styled console/server logs, `calcite.properties` keys, website strings, or translated docs (`docs/i18n/{zh-CN,ja,es,pt-BR,nb,sv}/`). Write natural, native-sounding phrasing for each language rather than literal English translations.
- CI enforces these standards on every PR before merge: `PR standards` checks the title, plain-English `## Summary`, embedded performance chart on performance PRs, `## Verification`, and `## Checklist`, and fails when the PR text or a changed file names or links the private task tracker (write task IDs such as `CAL-163` as plain text); `Format` runs `calx fmt --check` on changed Calx files; `i18n parity` runs `calx tools/check_i18n.calx` across server translations, `calcite.properties` descriptions, console `Look.Words` logs, and translated docs; `Site` runs website typecheck, lint, and build when site or site-consumed docs/data change; and `Rig gate` runs affected tests and parity probes.
- `Rig` CI runs against the newest complete `v*` release of `ellipog/calx` on both PRs and `main` pushes. If a PR needs a Calx commit that is newer than the newest complete release, put that commit's full 40-character lowercase hex SHA (alone, with an optional trailing newline) in `.github/calx-min-commit`. CI then builds that commit from source (cached per OS and SHA) until `ellipog/calx` publishes a complete `v*` release containing it, at which point `.github/calx-min-commit` retires automatically with no cleanup PR required. Any malformed file, unknown SHA, or failed comparison stops `Plan` with an error.

### Group related changes

- Aim for one PR per area or kind of fix, not one per call site. For example, group NBT numeric getter fixes, entity index lookups, or management WebSocket fixes. If you're preparing dozens of PRs, combine related changes into fewer PRs. There is no cap on open PRs, and a small PR is fine for a one-off bug.
- Keep each PR focused on one theme. Test each behavior change, including the case where it differs from Vanilla. For parity claims, name the Vanilla class and method you checked in `## Details`.
- Before opening a PR, check it against main and your other open PRs. Rebase if needed and combine overlapping work rather than opening competing PRs.
- For performance changes, use a benchmark on a representative world or Rig fixture. A synthetic microbenchmark alone isn't enough to show a server-level improvement.
- The same verification standards apply to AI-assisted changes. You are responsible for checking and testing what you submit.

## Performance charts

`site/scripts/chart.tsx` renders Calcite-styled cobalt-on-paper PNG charts across 12 panel types (`bar`, `compare`, `line`, `columns`, `breakdown`, `range`, `delta`, `waterfall`, `scatter`, `heatmap`, `histogram`, `table`), with multi-panel layouts (`layout` or arbitrary `rowsLayout`), KPI stat strips, reference lines, log axes, spread bands, annotations, CSV input, and batch mode:

```sh
cd site
bun run chart -- path/to/spec.json --both --out chart.png
bun run chart -- path/to/spec.json --out chart.png
bun run chart -- path/to/spec.json --invert --out chart-dark.png
bun run chart -- --csv results.csv --type line --title "Scaling" --out scaling.png
bun run chart -- --type compare --title "Warm boot" --unit ms --better lower \
  --series "main,This PR" --row "Done:664.8,34.3" --row "First list:766.3,139.1" --out boot.png
bun run chart -- --help
```

To support both light and dark GitHub themes, pass `--both` (writes `<name>.png` and `<name>-dark.png` together) or run a second pass with `--invert`.

The `media` branch is organized by asset type and subsystem so the root stays clean:

- `charts/<area>/<slug>/<file>.png` where `<area>` is one of `tick`, `worldgen`, `storage`, `memory`, `startup`, `network`, `light`, or `other`
- `screenshots/<surface>/<slug>/<file>.png` where `<surface>` is one of `console`, `site`, or `game`
- `posts/<slug>/<file>` for social and release graphics from `site/scripts/post.tsx`

Use a short lowercase kebab-case `<slug>` (2-4 words, prefixed with the task ID when one exists, for example `cal-72-chunk-io`). Publish files directly to `media` without switching branches or creating worktrees, and print the ready-to-paste `<picture>` block, with:

```sh
calx tools/publish_media.calx --area tick --slug cal-1556-tick-mspt tick-mspt.png tick-mspt-dark.png
```

Embed light and dark charts with `<picture>`:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ellipog/calcite/media/charts/<area>/<slug>/chart-dark.png">
  <img alt="Chart description" src="https://raw.githubusercontent.com/ellipog/calcite/media/charts/<area>/<slug>/chart.png" width="900">
</picture>
```

## Running checks

Formatting and i18n parity:

```sh
calx fmt --check <files>
calx tools/check_i18n.calx --base origin/main
```

Plugin ABI: after editing `plugins/api/v1/calcite_v1.toml`, regenerate the host module, SDK and reference docs, and commit what it writes (`--check` fails on drift):

```sh
calx tools/gen_plugin_abi.calx
calx tools/gen_plugin_abi.calx --check
```

Single test:

```sh
calx src/test/<name>.calx
```

Full unit suite (with leak checking):

```sh
CALX_LEAKS=1 calx src/test/run.calx --suite --mode debug
CALX_LEAKS=1 calx src/test/run.calx --suite --mode release
```

Oracle rig probes (for vanilla parity changes; requires Java 25 for vanilla recording and packet checks):

```sh
calx rig/runner/rig.calx score --probe <name>
```

Multi-threaded lockstep check:

```sh
calx rig/lockstep.calx
```

Website (`site/`):

```sh
cd site && bun run typecheck && bun run lint && bun run build
```
