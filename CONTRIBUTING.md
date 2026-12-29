# Contributing

Issues, ideas and pull requests are welcome.

Contributions are licensed under the [MIT License](LICENSE), like the rest of Calcite. No CLA or sign-off is required. Calcite contains no Mojang code or assets.

Plugins aren't contributions to Calcite. They use the MIT plugin API, can have any license, and need nothing.

## Pull requests

- Use a short, imperative title of 8 to 120 characters, starting with a capital letter. Squash-merged PR titles feed directly into the nightly changelog. Changes to the server or `plugins/sdk/` are grouped by the title: `Optimize`, `Speed up`, `Cut` and `Reduce` under Performance; `Add`, `Implement`, `Support`, `Upgrade`, `Introduce`, `Enable` and `Port` under Features; others under Fixes. Everything else, such as tests, tools and docs, goes in a section of its own.
- Start `## Summary` with a short plain-English explanation of what changed for players, server operators or developers, without symbol names, file paths, decision IDs or code blocks. Put the code-level breakdown (files, functions, vanilla classes/methods, decision IDs, packet/RNG counts) under `## Details`.
- Add or update tests for every behavior change, and run existing tests before opening a PR so nothing regresses.
- For performance changes (tick time, throughput, memory or startup), include a `## Performance` section with before/after measurements and an embedded chart in Calcite's site style rendered with `cd site && bun run chart`. Host chart PNGs on the `media` branch under `charts/<area>/<slug>/` (using `calx tools/publish_media.calx`, or on your fork's `media` branch, or attach them directly to the PR on GitHub); never commit PR chart PNGs to `main`. Ready PRs with `## Performance` (or `## Benchmark(s)`) fail `PR standards` CI without an embedded image, and links to `ellipog/calcite`'s `media` branch must follow the organized layout below.
- Record a decision that settles a question as a file of its own in [`docs/decisions/`](docs/decisions/README.md), not as a row in `docs/decisions.md`.
- List the checks you ran (and anything you didn't run, such as the Java oracle rig) in the PR description.
- End the description with an `AI-Models:` line, below `## Checklist`, naming the AI models used for the PR: `AI-Models: none`, or a comma-separated list such as `AI-Models: claude-opus-5-6, gpt-5.4`. Statistics are read from it, so nothing comes after it. `PR standards` CI fails a ready PR without it. A draft can leave it out. A name that isn't in `KNOWN_MODELS` in `tools/check_pr.calx` gets a warning, which doesn't fail the check: fix the spelling, or leave it if the model is new.
- Keep all nine supported languages (`en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl`) in sync whenever you add or change Calcite commands, in-game messages, Calcite-styled console/server logs, `calcite.properties` keys, website strings, or translated docs (`docs/i18n/{zh-CN,ja,es,pt-BR,nb,sv,de,pl}/`). Write natural, native-sounding phrasing for each language rather than literal English translations.
- CI enforces these standards on every PR before merge: `PR standards` checks the title, plain-English `## Summary`, embedded performance chart on performance PRs, `## Verification`, a `## Checklist` with every box ticked, and the `AI-Models:` line at the bottom, and fails when the PR text or a changed file names or links the private task tracker (write task IDs such as `CAL-163` as plain text), or when a changed test in `src/test/` returns early without printing `ok`, which its last line has to be wherever it passes, also on a system it skips; `Format` runs `calx fmt --check` on changed Calx files, apart from `plugins/samples/` and `docs/sketches/`; `i18n parity` runs `calx tools/check_i18n.calx` across server translations, `calcite.properties` descriptions, console `Look.Words` logs, and translated docs; `Site` runs website tests, typecheck, lint, and build when site or site-consumed docs/data change; and `Rig gate` runs affected tests and parity probes. `Rig gate` runs on Linux only, unless a maintainer adds the `windows-ci` label, or `full-ci` for every test on both systems. It fails on a run that started without a label the PR has now: re-run the cancelled run that has it, or remove the label and add it again. A draft without either label gets the build and the unit tests but not the server tests. If the change needs those, its `Rig gate` stays red until you mark it ready for review, which runs them. `Format` also runs `calx tools/check_docs.calx`, which fails when a PR leaves a page naming a file, heading, command, option or setting that's gone, or a default, permission level, count or version the code no longer has, or when a new decision isn't a file in the form it should have. CI also checks that the plugin guide names every plugin ABI function, event and provider in every language, and that tests in `src/test/` declare `pub fn main()` and import `test.support.loopback` rather than copy its server harness.
- `Rig` CI on `main` runs against the newest complete `v*` release of `ellipog/calx`, and on PRs against the newest one `main` has passed on. If a PR needs a Calx commit that is newer than the newest complete release, put that commit's full 40-character lowercase hex SHA (alone, with an optional trailing newline) in `.github/calx-min-commit`. CI then builds that commit from source (cached per OS and SHA) until `ellipog/calx` publishes a complete `v*` release containing it, at which point `.github/calx-min-commit` retires automatically with no cleanup PR required. Any malformed file, unknown SHA, or failed comparison stops `Plan` with an error.

### Group related changes

- Aim for one PR per area or kind of fix, not one per call site. For example, group NBT numeric getter fixes, entity index lookups, or management WebSocket fixes. If you're preparing dozens of PRs, combine related changes into fewer PRs. There is no cap on open PRs, and a small PR is fine for a one-off bug.
- Keep each PR focused on one theme. Test each behavior change, including the case where it differs from Vanilla. For parity claims, name the Vanilla class and method you checked in `## Details`.
- Before opening a PR, check it against main and your other open PRs. Rebase if needed and combine overlapping work rather than opening competing PRs.
- For performance changes, use a benchmark on a representative world or Rig fixture. A synthetic microbenchmark alone isn't enough to show a server-level improvement.
- The same verification standards apply to AI-assisted changes. You are responsible for checking and testing what you submit.

## Stable releases

Each Saturday `main` is branched off as the next stable release, such as `release/1.1`. For a week that branch only gets fixes, and the Saturday after it's released. A crash, lost data or a security hole in the newest release is fixed right away as 1.1.1, on any day. The steps for making a release are at the top of [`nightly.yml`](.github/workflows/nightly.yml). A maintainer starts each one by hand.

`calx tools/release_branch.calx` says which branch it would make and from which commit, and `--push` makes it. It starts from the newest nightly, which is the newest commit on `main` that passed every test. If `main` is failing that day, that's the last commit that passed. If that commit is three days old or more, it makes no branch and says so.

### Copying a fix to a release branch

A fix is merged on `main` first. Then a maintainer copies it to the branch, together with the others that are ready, in one pull request:

1. Start a branch from the release branch, and copy each fix's squash commit from `main`, in the order they were merged:

   ```sh
   git fetch origin
   git switch --no-track -c release-1.1-fixes origin/release/1.1
   git cherry-pick <commit on main> <commit on main>
   ```

   If one doesn't apply, it needs something from `main` that the branch doesn't have. Rewrite the fix for the branch, or leave it for the next release. Don't copy the feature it needs.
2. Run `calx check src/calcite.calx`, the tests those pull requests changed, and `calx tools/run_inline_tests.calx`.
3. Open one pull request with the release branch as its base and the `full-ci` label. Name the pull requests it copies.
4. Squash-merge it when it's green. In the message, list each fix with its pull request and its commit on `main`, and add a `Co-authored-by` line for each author who isn't you.
5. The merge starts `rig` on the release branch, and that starts `rig-deep`. Both have to pass on that commit before it can be released. If one fails by chance, use "Re-run failed jobs" on that run.

## Performance charts

`site/scripts/chart.tsx` renders Calcite-styled cobalt-on-paper PNG charts across 12 panel types (`bar`, `compare`, `line`, `columns`, `breakdown`, `range`, `delta`, `waterfall`, `scatter`, `heatmap`, `histogram`, `table`), with multi-panel layouts (`layout` or arbitrary `rowsLayout`), KPI stat strips, reference lines, log axes, spread bands, annotations, CSV input, and batch mode. It needs [Bun](https://bun.sh) (CI uses 1.4.5), and `bun install` once in `site/`:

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

Formatting, the docs, i18n parity, plugin guide coverage and the loopback harness check:

```sh
calx fmt --check <files>
calx tools/check_docs.calx --base origin/main
calx tools/check_i18n.calx --base origin/main
calx tools/check_plugin_guides.calx
calx tools/check_loopback.calx <src/test files>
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

Full unit suite, in debug with leak checking (only debug builds have it) and in release:

```sh
CALX_LEAKS=1 calx src/test/run.calx --suite --mode debug
calx src/test/run.calx --suite --mode release
```

Oracle rig probes (for vanilla parity changes; requires Java 25 for vanilla recording and packet checks):

```sh
calx rig/runner/rig.calx score --probe <name>
```

Multi-threaded lockstep check:

```sh
calx rig/lockstep.calx
```

Website (`site/`, after `bun install`):

```sh
cd site && bun test && bun run typecheck && bun run lint && bun run build
```
