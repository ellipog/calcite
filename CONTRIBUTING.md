# Contributing

Issues, ideas and pull requests are welcome.

Contributions are licensed under the [MIT License](LICENSE), like the rest of Calcite. No CLA or sign-off is required. Calcite contains no Mojang code or assets.

Plugins aren't contributions to Calcite. They use the MIT plugin API, can have any license, and need nothing.

## Pull requests

- Use a short, imperative title. Squash-merged PR titles feed directly into the nightly changelog (`Optimize`, `Speed up`, `Cut` and `Reduce` group under Performance; `Add`, `Implement`, `Support` and `Upgrade` under Features; others under Fixes).
- Add or update tests for every behavior change, and run existing tests before opening a PR so nothing regresses.
- For gameplay, protocol or worldgen changes, name the vanilla class or method the behavior matches.
- List the checks you ran (and anything you didn't run, such as the Java oracle rig) in the PR description.

## Running checks

Formatting:

```sh
calx fmt --check <files>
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
