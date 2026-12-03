# Block entity types

[Checklist](../checklist.md)

| Block entity type | Blocks | Sessions | coverage.md | Calcite | Differs | Seen |
|---|---|---|---|---|---|---|
| `banner` | black_banner, black_wall_banner, blue_banner, blue_wall_banner +28 | `use-items`, `raid-banner`, `adventure-checks` +7 | yes | 129 | L | M |
| `barrel` | barrel | `spill`, `place-creative`, `use-containers` +10 | yes | 33 | L | M |
| `beacon` | beacon | `beacons`, `beacon-menu`, `traders` +1 | yes | 103 | L | M |
| `beehive` | beehive | `hive-fire`, `pick-data`, `box-break` +10 | yes | 66 | L | M |
| `bell` | bell | `use`, `bell`, `raid` +14 | yes | 45 | L | M |
| `blast_furnace` | blast_furnace | `furnaces` | yes | 27 | L | M |
| `brewing_stand` | brewing_stand | `menu-destroy`, `tickers`, `brewing` +1 | yes | 16 | L | M |
| `brushable_block` |  | none | no | 10 | L | M |
| `calibrated_sculk_sensor` | calibrated_sculk_sensor | `world-commands` | yes | 10 | L | M |
| `campfire` | campfire, soul_campfire | `spill`, `stand-hits`, `douse` +8 | yes | 62 | L | M |
| `chest` | chest, copper_chest, ender_chest, exposed_copper_chest +7 | `spill`, `place-creative`, `use-containers` +61 | yes | 508 | L | M |
| `chiseled_bookshelf` | chiseled_bookshelf | `use-books`, `bookshelf-hoppers` | yes | 16 | L | M |
| `command_block` | chain_command_block, command_block, repeating_command_block | `dig`, `dig-creative`, `dig-timed` +7 | yes | 17 | L | M |
| `comparator` | comparator | `use`, `lectern-take`, `comparator-place` +15 | yes | 49 | L | M |
| `conduit` | conduit | `conduit` | yes | 60 | L | M |
| `copper_golem_statue` | copper_golem_statue, exposed_copper_golem_statue, oxidized_copper_golem_statue, waxed_copper_golem_statue +4 | `pick-data`, `golem-statue`, `block-tools` | yes | 3 | L | M |
| `crafter` | crafter | `cart-droppers`, `nether-water`, `crafter-specials` +8 | yes | 65 | L | M |
| `creaking_heart` | creaking_heart | `creaking-heart`, `creaking-hits`, `world-commands` | yes | 15 | L | M |
| `daylight_detector` | daylight_detector | `use` | yes | 5 | L | M |
| `decorated_pot` | decorated_pot | `spill`, `use-books`, `adventure-checks` +10 | yes | 29 | L | M |
| `dispenser` | dispenser | `place-creative`, `use-containers`, `arrow-thorns` +16 | yes | 143 | L | M |
| `dropper` | dropper | `cart-droppers`, `nether-water`, `receivers` +2 | yes | 42 | L | M |
| `enchanting_table` | enchanting_table | `enchanting` | yes | 12 | L | M |
| `end_gateway` | end_gateway | `gateways` | yes | 21 | L | M |
| `end_portal` | end_portal | `fortune`, `creeper-heads`, `end-portal-riders` +120 | yes | 19 | L | M |
| `ender_chest` | ender_chest | `use-containers` | yes | 9 | L | M |
| `furnace` | blast_furnace, furnace | `spill`, `place`, `pick-data` +10 | yes | 117 | L | M |
| `hanging_sign` | acacia_hanging_sign, acacia_wall_hanging_sign, bamboo_hanging_sign, bamboo_wall_hanging_sign +22 | `place-more`, `signs` | no | 12 | L | M |
| `hopper` | hopper | `spill`, `place-creative`, `use-containers` +21 | yes | 132 | L | M |
| `jigsaw` | jigsaw | `place-commands`, `place-edge`, `world-commands` | yes | 90 | L | M |
| `jukebox` | jukebox | `spill`, `use-books`, `allay-dupe` +3 | yes | 62 | L | M |
| `lectern` | lectern | `spill`, `place`, `use-books` +8 | yes | 46 | L | M |
| `mob_spawner` |  | none | yes | 16 | L | M |
| `piston` | moving_piston, piston, sticky_piston | `place-creative`, `glazed-pistons`, `nether-water` +4 | yes | 171 | L | M |
| `potent_sulfur` | potent_sulfur | `potent-sulfur`, `sulfur-stand`, `place-more` | yes | 14 | L | M |
| `sculk_catalyst` | sculk_catalyst | `orbs`, `growth-particles`, `sculk-catalyst` +3 | yes | 12 | L | M |
| `sculk_sensor` | calibrated_sculk_sensor, sculk_sensor | `eaten`, `sculk-eaten`, `kill-unliving` +11 | yes | 14 | L | M |
| `sculk_shrieker` | sculk_shrieker | `boat-shrieker`, `sculk-shriek`, `sculk-removed` +1 | no | 11 | L | M |
| `shelf` | acacia_shelf, bamboo_shelf, birch_shelf, cherry_shelf +9 | `use-books`, `sculk-bounce`, `shelf-hoppers` | yes | 55 | L | M |
| `shulker_box` | black_shulker_box, blue_shulker_box, brown_shulker_box, cyan_shulker_box +13 | `place-creative`, `use-containers`, `place-blocked` +13 | yes | 52 | L | M |
| `sign` | acacia_hanging_sign, acacia_sign, acacia_wall_hanging_sign, acacia_wall_sign +48 | `op-blocks`, `place-more`, `signs` +2 | yes | 186 | L | M |
| `skull` | skeleton_skull, skeleton_wall_skull, wither_skeleton_skull, wither_skeleton_wall_skull | `place-creative`, `wall-heads`, `wither-skulls` +4 | yes | 62 | L | M |
| `smoker` | smoker | `furnaces` | yes | 33 | L | M |
| `structure_block` | structure_block | `op-blocks`, `structure-blocks`, `place-commands` | yes | 40 | L | M |
| `test_block` | test_block | `place-commands` | yes | 20 | L | M |
| `test_instance_block` | test_instance_block | `place-commands`, `world-commands` | yes | 18 | L | M |
| `trapped_chest` | trapped_chest | `use-containers` | yes | 25 | L | M |
| `trial_spawner` | trial_spawner | `trial-spawners`, `trial-pair`, `odd-spawns` +1 | yes | 25 | L | M |
| `vault` | vault | `vaults`, `world-commands` | yes | 39 | L | M |
