# Commands and data packs: what Calcite lacks against vanilla 26.3

Checked against `oracle/decompiled/26.3` and Calcite at `0061b505`. Every executable path of vanilla's dedicated-server command tree (`generated/26.3/command_tree.json`, 1536 paths; listing in `paths.txt` beside this file) was matched against `server.commands.command_of` / `execute_of`. A path not matched there parses but fails at run time with "Calcite doesn't run this command yet" (`src/server/network.calx:51691`). Things Calcite does fully are left out. Sizes: xs under a day, s a day or two, m a few days, l a week or two, xl longer.

| vanilla thing (class or command form) | what Calcite lacks | where in Calcite (file:line, or "none") | rough size |
| --- | --- | --- | --- |
| **Commands: forms that run but only partly** | | | |
| **Execute** | | | |
| **Loot conditions / predicates (`LootItemConditionTypes`)** | | | |
| **Entity predicates (`EntitySubPredicates`, used by loot conditions, `execute if predicate`, selectors' `predicate=`)** | | | |
| **Item, block and location predicates** | | | |
| **Number providers (`ContextIntProviderTypes`, `ContextFloatProviderTypes`)** | | | |
| **Loot entries and item modifiers (`LootPoolEntries`, `LootItemFunctions`)** | | | |
| **Data packs, `/reload`, `/datapack`, registries** | | | |
