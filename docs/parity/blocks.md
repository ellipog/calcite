# Blocks and block entities: what Calcite lacks against vanilla 26.3

Calcite's per-method class dispatch (`onPlace`, `affectNeighborsAfterRemoval`, `neighborChanged`, `tick`, `randomTick`, `updateShape`, `canSurvive`, `mayPlaceOn`, `handlePrecipitation`, signals, `getAnalogOutputSignal`, `getStateForPlacement`, `canBeReplaced`, `setPlacedBy`, `useItemOn`, `useWithoutItem`) names every declaring class in `generated/26.3/block_flags.json` except the ones in this table (`coverage.calx` → `coverage.txt`). `attack`, `stepOn`, `fallOn`, `bounceOn`, `playerWillDestroy`, `playerDestroy`, `spawnAfterBreak`, `triggerEvent`, bone meal, `onLand`/`onBrokenAfterFall`, pick block and the block entity tickers were checked by hand and are complete apart from the rows below. Paths are under `src/`.

| vanilla class | overrides Calcite lacks | where in Calcite | size |
| --- | --- | --- | --- |
| **Containers** | | | |
| **Sculk** | | | |
| **Spawners** | | | |
| **Portals** | | | |
| **Other** | | | |
