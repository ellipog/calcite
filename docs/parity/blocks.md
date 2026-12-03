# Blocks and block entities: what Calcite lacks against vanilla 26.3

Calcite's per-method class dispatch (`onPlace`, `affectNeighborsAfterRemoval`, `neighborChanged`, `tick`, `randomTick`, `updateShape`, `canSurvive`, `mayPlaceOn`, `handlePrecipitation`, signals, `getAnalogOutputSignal`, `getStateForPlacement`, `canBeReplaced`, `setPlacedBy`, `useItemOn`, `useWithoutItem`) names every declaring class in `generated/26.3/block_flags.json` except the ones in this table (`coverage.calx` → `coverage.txt`). `attack`, `stepOn`, `fallOn`, `bounceOn`, `playerWillDestroy`, `playerDestroy`, `spawnAfterBreak`, `triggerEvent`, bone meal, `onLand`/`onBrokenAfterFall`, pick block and the block entity tickers were checked by hand and are complete apart from the rows below. Paths are under `src/`.

| vanilla class | overrides Calcite lacks | where in Calcite | size |
| --- | --- | --- | --- |
| **Containers** | | | |
| **Sculk** | | | |
| **Spawners** | | | |
| **Portals** | | | |
| `NetherPortalBlock` | `getPortalDestination` for a fireball, wind charge or other `AbstractHurtingProjectile` where there's no way out, no portal found and none made: it moves into the portal and goes through in the same tick, which Calcite's tick start doesn't foresee (`portals_coming` has thrown items and arrows only). Vanilla keeps it where it is, as its tick goes on, but Calcite has already taken it out of its level, and reports it. What the tick start foresees stays (CAL-687). | server/network.calx (`entity_travel`, `way_out_for`); world/entities.calx (`portals_coming`) | s |
| **Other** | | | |
