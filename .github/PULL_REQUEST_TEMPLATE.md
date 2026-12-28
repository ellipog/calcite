## Summary

<!-- Plain English: what changed for players, server operators, or developers. Avoid function/field names and file paths here. -->

## Details

<!-- Technical breakdown: files, symbols, vanilla classes/methods, decision IDs, packet/RNG counts. Remove for small PRs. -->

## Performance

<!-- Required for performance PRs (speed, tick time, memory, or startup; enforced by PR standards CI): include before/after measurements and an embedded chart rendered with `cd site && bun run chart -- spec.json --both --out name.png` (publish to the `media` branch under `charts/<area>/<slug>/` with `calx tools/publish_media.calx`, use your fork's `media` branch, or attach to the PR; see CONTRIBUTING.md). Remove this section if not applicable. -->

## Verification

<!-- Commands run and results (unit suite, rig score, benchmarks, calx fmt --check). Note anything not run. -->

## Checklist

- [ ] Plain-English summary at the top
- [ ] Related changes are grouped in one PR with a single theme
- [ ] Performance chart rendered with `cd site && bun run chart` and embedded in `## Performance` (or N/A for non-performance changes)
- [ ] Added or updated tests covering the change (or N/A for docs-only changes)
- [ ] Ran the relevant tests and checks to verify nothing broke
- [ ] `calx fmt --check` passes on changed Calx files (or N/A)
- [ ] Updated all 9 languages (`en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl`) for any new/changed Calcite commands, messages, logs, settings, or translated docs (`calx tools/check_i18n.calx`)
- [ ] Updated the docs, READMEs and website text this change makes wrong or incomplete (or N/A)
- [ ] No Mojang code or assets included

<!-- Last line of the description: `none` if no AI was used, or the model names separated by commas, e.g. `claude-opus-5-6, gpt-5.4`. -->

AI-Models:
