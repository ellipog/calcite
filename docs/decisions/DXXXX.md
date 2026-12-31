# DXXXX: A plugin can own whole stages of a dimension's generation

- **Date:** 2026-12-31
- **Applies from:** Phase 7

A plugin that replaced a stage with `worldgen_claim` still had vanilla's answer behind it: it could ask for it, and a claim couldn't cover the carvers, the base heights or `/locate biome`. A generator whose land isn't vanilla's needs all of them, or villages stand at heights the land doesn't have and lookups name biomes that aren't there.

**A whole generator.** `worldgen_generator` claims stages as `worldgen_claim` does, but owns them. Vanilla is never made for them, so `provider_call_vanilla` returns `unsupported`, and an owned `/locate` that fails, or whose plugin is disabled, finds nothing. A failed stage leaves its chunk unmade, as for every claim. The world's record of its generators and their config is the one from [D2741](D2741.md): the claim has no version or settings of its own.

**New stages and operations.** `carvers` (2048) is a stage only where a plugin claims it. Without such a claim, vanilla's surface rules and carvers stay one stage, interleaved as before. Base heights (1024) and `/locate biome` (4096) are operations, replace-only like the other lookups. Structures are fitted to the base heights, so they count as something that makes chunks: they're kept in the world's record, and a failed one leaves the chunk unmade.

**What a stage asks for.** Blocks, ticks, features, templates and vanilla's own parts that a `features` call asks for are placed after it returns, in the order it asked. A recording keeps them in that order, and a replay does the same without the plugin.

**Shared work.** The workers of a claim share a cache of up to 256 MiB per plugin. Its values follow from the key, the seed and the config alone, so dropping one changes no chunk and a recording leaves the cache out.
