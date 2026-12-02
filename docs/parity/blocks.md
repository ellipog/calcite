# Blocks and block entities: what Calcite lacks against vanilla 26.3

Calcite's per-method class dispatch (`onPlace`, `affectNeighborsAfterRemoval`, `neighborChanged`, `tick`, `randomTick`, `updateShape`, `canSurvive`, `mayPlaceOn`, `handlePrecipitation`, signals, `getAnalogOutputSignal`, `getStateForPlacement`, `canBeReplaced`, `setPlacedBy`, `useItemOn`, `useWithoutItem`) names every declaring class in `generated/26.3/block_flags.json` except the ones in this table (`coverage.calx` → `coverage.txt`). `attack`, `stepOn`, `fallOn`, `bounceOn`, `playerWillDestroy`, `playerDestroy`, `spawnAfterBreak`, `triggerEvent`, bone meal, `onLand`/`onBrokenAfterFall`, pick block and the block entity tickers were checked by hand and are complete apart from the rows below. Paths are under `src/`.

| vanilla class | overrides Calcite lacks | where in Calcite | size |
| --- | --- | --- | --- |
| **Containers** | | | |
| `LecternBlock` | Clicks in the lectern menu are only reported (the `LecternMenu` row in items.md). A book's selector, score and NBT text isn't resolved as it's put on, as on opening it (items.md) | server/network.calx:14204; world/block_use.calx:459 | s |
| `ComposterBlock` (via `WorkAtComposter`) | A villager composting reads its seeds' `layers` as vanilla's four `compostable/*` providers are, not as the level's registry has them, and throws for any other provider | world/block_use.calx:1869; world/mob.calx:14803 | xs |
| `DispenserBlock` | Enchantment effects on a dispensed projectile as it spawns. A dispensed shulker box whose item components don't map to block entity data throws | server/network.calx:14951; world/dispenser.calx:563 | xs |
| `BeehiveBlockEntity` | An occupant that isn't a bee (for example one put in with `/data`) is never released | world/block_entity_ticks.calx:552-555 | xs |
| **Sculk** | | | |
| `SculkShriekerBlock` | `stepOn` via `tryGetPlayer`: a boat a player steers, its controlling passenger, doesn't shriek | world/boat.calx:790 | xs |
| `SculkBlock` (`SculkSpreader` charge replacing a block) | `pushEntitiesUp` when the block it replaces is lower than a full block and isn't mud or soul sand, the only such blocks in vanilla's `#sculk_replaceable` (one a data pack adds) | world/sculk_spread.calx:454 | xs |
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
