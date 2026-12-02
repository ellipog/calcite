# Blocks and block entities: what Calcite lacks against vanilla 26.3

Calcite's per-method class dispatch (`onPlace`, `affectNeighborsAfterRemoval`, `neighborChanged`, `tick`, `randomTick`, `updateShape`, `canSurvive`, `mayPlaceOn`, `handlePrecipitation`, signals, `getAnalogOutputSignal`, `getStateForPlacement`, `canBeReplaced`, `setPlacedBy`, `useItemOn`, `useWithoutItem`) names every declaring class in `generated/26.3/block_flags.json` except the ones in this table (`coverage.calx` → `coverage.txt`). `attack`, `stepOn`, `fallOn`, `bounceOn`, `playerWillDestroy`, `playerDestroy`, `spawnAfterBreak`, `triggerEvent`, bone meal, `onLand`/`onBrokenAfterFall`, pick block and the block entity tickers were checked by hand and are complete apart from the rows below. Paths are under `src/`.

| vanilla class | overrides Calcite lacks | where in Calcite | size |
| --- | --- | --- | --- |
| **Containers** | | | |
| `BeehiveBlockEntity` | An occupant that isn't a bee stays in, as vanilla's has it; one a pack adds to `#beehive_inhabitors` is reported, not let out (CAL-618) | world/block_entity_ticks.calx:552-555 | xs |
| **Sculk** | | | |
| **Spawners** | | | |
| `SpawnerBlock` / `SpawnerBlockEntity` (`BaseSpawner.serverTick`) | Spawn data whose entity Calcite keeps but doesn't run ("A spawner's {name}"): a mannequin or a fishing bobber | server/network.calx:23964 | s |
| `TrialSpawnerBlock` / `TrialSpawnerBlockEntity` | Spawn data whose entity Calcite keeps but doesn't run ("A trial spawner's {name}"): a mannequin or a fishing bobber | server/network.calx:22309 | s |
| **Portals** | | | |
| `EndGatewayBlock` / `TheEndGatewayBlockEntity` | `getPortalDestination` / `findOrCreateValidTeleportPos` for an entity that isn't a player going through a gateway with no exit yet (`GatewayExit.Missing`). Exit creation where the chunks it reads aren't full | server/level.calx:10851, 2823 | m |
| `NetherPortalBlock` | `getPortalDestination` for entities when the far chunks aren't loaded yet (vanilla waits a tick), or when there's no way out (vanilla keeps the entity where it is). An entity that can't be read again on the other side | server/network.calx:38327, 39035, 39039, 39061 | m |
| `EndPortalBlock` | `teleportSameDimension`, and an ender pearl leaving the End whose owner hasn't seen the credits | server/network.calx:39044, 39146 | s |
| **Technical (game master blocks)** | | | |
| `JigsawBlock` / `JigsawBlockEntity` | `generate` from `ServerboundJigsawGenerate` (`JigsawPlacement.generateJigsaw`) | server/network.calx:46586-46589 | l |
| **Other** | | | |
