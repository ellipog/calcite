# Parity with vanilla 26.3

What Calcite lacks against vanilla 26.3, area by area, checked against vanilla's source and Calcite's code on 2026-11-30 ([D1152](../decisions.md)). Phase 6 is done when nothing here is left (G6.3), a second audit finds nothing more (G6.4, [CAL-520](https://acta.aaenz.no/aaen-studios/calcite#CAL-520)), and some rig session runs each area's behaviour (G6.5, [CAL-521](https://acta.aaenz.no/aaen-studios/calcite#CAL-521)) ([D1161](../decisions.md)). A row goes once the change that does it lands.

| Area | File | Cards |
|---|---|---|
| Entities | [entities.md](entities.md) | [CAL-481](https://acta.aaenz.no/aaen-studios/calcite#CAL-481) to [CAL-492](https://acta.aaenz.no/aaen-studios/calcite#CAL-492) |
| Items, combat, loot, advancements, menus | [items.md](items.md) | [CAL-493](https://acta.aaenz.no/aaen-studios/calcite#CAL-493) to [CAL-497](https://acta.aaenz.no/aaen-studios/calcite#CAL-497) |
| Commands and data packs | [commands.md](commands.md) | [CAL-498](https://acta.aaenz.no/aaen-studios/calcite#CAL-498), [CAL-499](https://acta.aaenz.no/aaen-studios/calcite#CAL-499), [CAL-494](https://acta.aaenz.no/aaen-studios/calcite#CAL-494) |
| World generation and storage | [worldgen.md](worldgen.md) | [CAL-499](https://acta.aaenz.no/aaen-studios/calcite#CAL-499) to [CAL-502](https://acta.aaenz.no/aaen-studios/calcite#CAL-502), [CAL-74](https://acta.aaenz.no/aaen-studios/calcite#CAL-74) |
| Blocks and block entities | [blocks.md](blocks.md) | [CAL-503](https://acta.aaenz.no/aaen-studios/calcite#CAL-503), [CAL-504](https://acta.aaenz.no/aaen-studios/calcite#CAL-504) |
| Server, protocol and world-wide systems | [systems.md](systems.md) | [CAL-505](https://acta.aaenz.no/aaen-studios/calcite#CAL-505) to [CAL-510](https://acta.aaenz.no/aaen-studios/calcite#CAL-510), [CAL-58](https://acta.aaenz.no/aaen-studios/calcite#CAL-58) |

Which of each area's behaviour a rig session runs, and what none does yet, by risk: [coverage.md](coverage.md) (G6.5). Every entry of vanilla's own registries, data and mob AI against the sessions: [checklist.md](checklist.md), written by `rig/runner/checklist.calx`.

Known differences the rig shows, apart from these, are on the board under Phase 6 with the `sim` or `Bug` label: [CAL-526](https://acta.aaenz.no/aaen-studios/calcite#CAL-526), [CAL-527](https://acta.aaenz.no/aaen-studios/calcite#CAL-527), [CAL-542](https://acta.aaenz.no/aaen-studios/calcite#CAL-542), [CAL-544](https://acta.aaenz.no/aaen-studios/calcite#CAL-544), [CAL-548](https://acta.aaenz.no/aaen-studios/calcite#CAL-548), [CAL-550](https://acta.aaenz.no/aaen-studios/calcite#CAL-550), [CAL-568](https://acta.aaenz.no/aaen-studios/calcite#CAL-568), [CAL-606](https://acta.aaenz.no/aaen-studios/calcite#CAL-606), [CAL-607](https://acta.aaenz.no/aaen-studios/calcite#CAL-607), [CAL-608](https://acta.aaenz.no/aaen-studios/calcite#CAL-608), [CAL-613](https://acta.aaenz.no/aaen-studios/calcite#CAL-613), [CAL-615](https://acta.aaenz.no/aaen-studios/calcite#CAL-615).
