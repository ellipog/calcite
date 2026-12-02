# Blocks and block entities: what Calcite lacks against vanilla 26.3

Calcite's per-method class dispatch (`onPlace`, `affectNeighborsAfterRemoval`, `neighborChanged`, `tick`, `randomTick`, `updateShape`, `canSurvive`, `mayPlaceOn`, `handlePrecipitation`, signals, `getAnalogOutputSignal`, `getStateForPlacement`, `canBeReplaced`, `setPlacedBy`, `useItemOn`, `useWithoutItem`) names every declaring class in `generated/26.3/block_flags.json` except the ones in this table (`coverage.calx` → `coverage.txt`). `attack`, `stepOn`, `fallOn`, `bounceOn`, `playerWillDestroy`, `playerDestroy`, `spawnAfterBreak`, `triggerEvent`, bone meal, `onLand`/`onBrokenAfterFall`, pick block and the block entity tickers were checked by hand and are complete apart from the rows below. Paths are under `src/`.

| vanilla class | overrides Calcite lacks | where in Calcite | size |
| --- | --- | --- | --- |
| **Containers** | | | |
| **Sculk** | | | |
| **Spawners** | | | |
| **Portals** | | | |
| `NetherPortalBlock` | `getPortalDestination` for what isn't a player where there's no way out, no portal found and none made: vanilla keeps it where it is, as its tick goes on, but Calcite has already taken it out of its level, and reports it | server/network.calx (`entity_travel`); src/world/body.calx (`travel`) | s |
| `EndPortalBlock` | `teleportSameDimension` of what isn't a player, where the world's spawn is in the End: vanilla moves it within the End in its own tick, passengers along; Calcite leaves it and reports it | server/network.calx (`entity_travel`, `end_portal_open`); src/world/body.calx (`travel`) | s |
| **Technical (game master blocks)** | | | |
| `JigsawBlock` / `JigsawBlockEntity` | `generate` from `ServerboundJigsawGenerate` (`JigsawPlacement.generateJigsaw`) | server/network.calx:46586-46589 | l |
| **Other** | | | |
