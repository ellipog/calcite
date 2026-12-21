# Rig coverage of vanilla 26.3

Which vanilla behaviour some rig session runs, area by area (CAL-521, G6.5 in [D1161](../decisions.md)). Sessions are the configurations `rig/runner/sessions.calx --config` takes, judged by their steps, not their names.

This map has what the audits thought of. [checklist.md](checklist.md) has every entry of vanilla's own registries, data and mob AI against the sessions, and what this map leaves out (CAL-529).

It's a record from Phase 6, last updated on 2026-12-04. Sessions added since aren't in it, so a row that says none may be covered now. The file names in brackets are the audit's lists of gaps, which were removed once they were empty.

## Summary

| Group | Area | Covered | None |
|---|---|---|---|
| Entities | Kept-as-NBT types, markers, interactions and displays (entities.md) | 14 | 0 |
| Entities | Passive animals (entities.md) | 42 | 3 |
| Entities | Tameables (entities.md) | 27 | 3 |
| Entities | Equines (entities.md) | 18 | 1 |
| Entities | Golems and helpers (entities.md) | 18 | 2 |
| Entities | Water and ambient (entities.md) | 16 | 3 |
| Entities | Villagers and traders (entities.md) | 27 | 2 |
| Entities | Monsters: undead and common (entities.md) | 31 | 3 |
| Entities | Monsters: special (entities.md) | 21 | 1 |
| Entities | Nether mobs (entities.md) | 18 | 3 |
| Entities | Illagers (entities.md) | 9 | 0 |
| Entities | Bosses (entities.md) | 13 | 3 |
| Entities | Shared mob mechanics (entities.md) | 19 | 2 |
| Entities | Non-mob entities (entities.md) | 37 | 0 |
| Entities | Riding and vehicles (entities.md) | 22 | 3 |
| Entities | Spawning (entities.md) | 17 | 10 |
| Entities | Pathfinding (entities.md) | 12 | 0 |
| Entities | Mob effects (entities.md) | 17 | 2 |
| Entities | Attributes (entities.md) | 10 | 2 |
| Items, combat, loot, advancements and menus | Items: entities placed or spawned from items (items.md) | 17 | 0 |
| Items, combat, loot, advancements and menus | Items: used on blocks (items.md) | 18 | 3 |
| Items, combat, loot, advancements and menus | Items: used in the air or over time (items.md) | 24 | 4 |
| Items, combat, loot, advancements and menus | Items: hooks run for mobs (items.md) | 13 | 1 |
| Items, combat, loot, advancements and menus | Crafting and crafting hooks (items.md, first audit: done) | 15 | 7 |
| Items, combat, loot, advancements and menus | Data components (items.md) | 26 | 5 |
| Items, combat, loot, advancements and menus | Dispensers (items.md) | 23 | 5 |
| Items, combat, loot, advancements and menus | Enchantments: effects and enchantments (items.md) | 24 | 5 |
| Items, combat, loot, advancements and menus | Enchantments: providers (items.md) | 6 | 0 |
| Items, combat, loot, advancements and menus | Loot: conditions and predicates (items.md) | 14 | 2 |
| Items, combat, loot, advancements and menus | Loot: providers, entries and functions (items.md) | 13 | 0 |
| Items, combat, loot, advancements and menus | Loot: where tables are rolled (items.md) | 20 | 0 |
| Items, combat, loot, advancements and menus | Advancements: criterion triggers (items.md) | 41 | 7 |
| Items, combat, loot, advancements and menus | Advancements: rewards (items.md) | 5 | 1 |
| Items, combat, loot, advancements and menus | Recipe book (items.md) | 5 | 0 |
| Items, combat, loot, advancements and menus | Menus: click types and packet handling (items.md) | 11 | 3 |
| Items, combat, loot, advancements and menus | Menus: opening and validity (items.md) | 7 | 1 |
| Items, combat, loot, advancements and menus | Menus: each kind (first audit: done) | 19 | 3 |
| Items, combat, loot, advancements and menus | Menus: merchant (items.md) | 9 | 1 |
| Items, combat, loot, advancements and menus | Combat: damage types and sources (items.md) | 20 | 2 |
| Items, combat, loot, advancements and menus | Combat: attacks, weapons and blocking (items.md) | 21 | 2 |
| Items, combat, loot, advancements and menus | Combat: armor, toughness and protection (first audit: done) | 7 | 1 |
| Items, combat, loot, advancements and menus | Combat: mob effects (items.md) | 9 | 2 |
| Items, combat, loot, advancements and menus | Food, hunger and exhaustion (first audit: done) | 7 | 2 |
| Items, combat, loot, advancements and menus | Experience from items, enchanting and repair (first audit: done) | 12 | 0 |
| Commands and data packs | Execute (commands.md: Execute) | 21 | 1 |
| Commands and data packs | Data and NBT paths (commands.md: forms that parse but don't run; forms that run only partly) | 12 | 1 |
| Commands and data packs | Items, loot, give and clear (commands.md) | 16 | 2 |
| Commands and data packs | Scoreboard, teams, tags and triggers (commands.md) | 13 | 1 |
| Commands and data packs | Blocks and world editing (commands.md) | 9 | 1 |
| Commands and data packs | Entities: summon, kill, teleport and the rest (commands.md) | 18 | 0 |
| Commands and data packs | Functions, macros, schedule and return (commands.md) | 11 | 1 |
| Commands and data packs | World state commands (commands.md) | 11 | 1 |
| Commands and data packs | Chat, text and display commands (commands.md) | 9 | 0 |
| Commands and data packs | Server administration commands (commands.md) | 11 | 2 |
| Commands and data packs | Command blocks (commands.md) | 6 | 1 |
| Commands and data packs | Selectors (commands.md) | 9 | 0 |
| Commands and data packs | Parsing, suggestions, permissions and feedback (commands.md) | 9 | 2 |
| Commands and data packs | Predicates and number providers through commands (commands.md: Loot conditions; Entity predicates; Item, block and location predicates; Number providers) | 13 | 1 |
| Commands and data packs | Item modifiers through `/item modify` (commands.md: Loot entries and item modifiers) | 6 | 1 |
| Commands and data packs | Data packs, `/reload`, `/datapack`, registries (commands.md) | 15 | 3 |
| World generation and storage | Features (worldgen.md: Features) | 9 | 5 |
| World generation and storage | Structures (worldgen.md: Structures) | 11 | 16 |
| World generation and storage | Density functions, noise, aquifers, carvers and surface (worldgen.md: Density functions and noise router) | 9 | 2 |
| World generation and storage | Biomes and their placement (worldgen.md: Density functions and noise router; first audit: done) | 8 | 1 |
| World generation and storage | Dimension generators and presets (worldgen.md: Dimension generators and presets) | 11 | 3 |
| World generation and storage | Generation pipeline (worldgen.md: Generation pipeline) | 7 | 1 |
| World generation and storage | Structure placement and `/locate` (worldgen.md: Structures; first audit: done) | 11 | 2 |
| World generation and storage | Chunk storage and region files (worldgen.md: Chunk storage and upgrading old worlds) | 9 | 2 |
| World generation and storage | Level, player and saved data (worldgen.md: Chunk storage and upgrading old worlds) | 9 | 1 |
| World generation and storage | Upgrading old worlds (worldgen.md: Chunk storage and upgrading old worlds) | 0 | 6 |
| Blocks and block entities | Redstone (blocks.md) | 28 | 7 |
| Blocks and block entities | Plants (blocks.md) | 33 | 8 |
| Blocks and block entities | Containers (blocks.md) | 31 | 1 |
| Blocks and block entities | Fire and explosives (blocks.md) | 12 | 3 |
| Blocks and block entities | Sculk (blocks.md) | 9 | 0 |
| Blocks and block entities | Spawners, trial spawners and vaults (blocks.md) | 9 | 0 |
| Blocks and block entities | Portals (blocks.md) | 6 | 5 |
| Blocks and block entities | Technical blocks (blocks.md) | 9 | 2 |
| Blocks and block entities | Falling blocks (blocks.md) | 9 | 1 |
| Blocks and block entities | Fluids, snow and ice (blocks.md) | 11 | 1 |
| Blocks and block entities | Other blocks (blocks.md) | 29 | 5 |
| Blocks and block entities | Block placement, breaking, updates and shapes (blocks.md) | 15 | 0 |
| Server, protocol and world-wide systems | Protocol: serverbound packets (systems.md) | 48 | 16 |
| Server, protocol and world-wide systems | Protocol: clientbound packets never sent (systems.md) | 3 | 2 |
| Server, protocol and world-wide systems | Login, status, configuration and the player list (systems.md) | 12 | 9 |
| Server, protocol and world-wide systems | server.properties (systems.md) | 14 | 16 |
| Server, protocol and world-wide systems | Chat (systems.md) | 13 | 5 |
| Server, protocol and world-wide systems | Server lifecycle (systems.md) | 6 | 8 |
| Server, protocol and world-wide systems | Game rules (systems.md) | 30 | 16 |
| Server, protocol and world-wide systems | Raids (systems.md) | 9 | 6 |
| Server, protocol and world-wide systems | Dragon fight and end credits (systems.md) | 14 | 2 |
| Server, protocol and world-wide systems | Advancements (systems.md) | 10 | 2 |
| Server, protocol and world-wide systems | Saving and loading (systems.md) | 13 | 4 |
| Server, protocol and world-wide systems | Respawn and death (systems.md) | 11 | 5 |
| Server, protocol and world-wide systems | Chunk sending and tracking (first audit: done) | 10 | 2 |
| Server, protocol and world-wide systems | Ticking (first audit: done) | 6 | 2 |
| Server, protocol and world-wide systems | Difficulty (first audit: done) | 6 | 1 |
| Server, protocol and world-wide systems | Weather and the day cycle (first audit: done) | 10 | 0 |
| Server, protocol and world-wide systems | World border (first audit: done) | 5 | 2 |
| Server, protocol and world-wide systems | Keep-alive and disconnects (first audit: done) | 5 | 5 |
| Server, protocol and world-wide systems | Whitelist, bans and ops (first audit: done) | 6 | 4 |
| Server, protocol and world-wide systems | RCON and query (first audit: done) | 0 | 3 |
| Areas the first audit called done | Scoreboard (first audit: done) | 25 | 3 |
| Areas the first audit called done | Teams (first audit: done) | 13 | 1 |
| Areas the first audit called done | Raids (first audit: done) | 14 | 7 |
| Areas the first audit called done | Statistics (first audit: done) | 17 | 3 |
| Areas the first audit called done | Player survival basics (first audit: done) | 28 | 8 |
| Areas the first audit called done | Sleeping and beds (first audit: done) | 10 | 5 |
| Areas the first audit called done | Weather and time (first audit: done) | 12 | 4 |
| Areas the first audit called done | World border (first audit: done) | 7 | 3 |
| Areas the first audit called done | Fluids (first audit: done) | 16 | 2 |
| Areas the first audit called done | Fire (first audit: done) | 14 | 3 |
| Areas the first audit called done | Explosions (first audit: done) | 19 | 4 |
| Areas the first audit called done | Light (first audit: done) | 10 | 1 |
| Areas the first audit called done | Random ticks and growth (first audit: done) | 8 | 2 |
| Areas the first audit called done | Villages (first audit: done) | 12 | 1 |
| Areas the first audit called done | Natural spawning (first audit: done) | 10 | 7 |
| All | | 1694 | 354 |

## Uncovered, by risk

Differs: how likely Calcite's differs from vanilla's. Seen: how much a player would see it. Rows rated lower than these are `none` in the tables below.

| # | Behaviour | Area | Differs | Seen |
|---|---|---|---|---|
| 1 | Old chunks blended into new terrain (`blend_alpha`, `blend_offset`, `blend_density`, biome blending) | Density functions, noise, aquifers, carvers and surface | H | H |
| 2 | Chunks, entity chunks and POI chunks older than 26.3 upgraded as they load | Upgrading old worlds | H | H |
| 3 | `level.dat`, player data, advancements, stats and saved data from older versions upgraded | Upgrading old worlds | H | H |
| 4 | Player through a nether portal: delay, search for or build the far portal | Portals | H | H |
| 5 | ChatCommandSigned, ChatSessionUpdate, ChatAck | Serverbound packets | H | H |
| 6 | Server list with players on: count, sample names, hidden or anonymous players | Login, status, configuration and the player list | H | H |
| 7 | Zombified piglins forgetting anger together when it resets | Nether mobs | H | M |
| 8 | Happy ghast, ravager and strider dismounting underwater; players on such mobs | Riding and vehicles | H | M |
| 9 | Frogs, camels, axolotls, turtles, bees spawning naturally | Spawning | H | M |
| 10 | Husk camel-husk jockey | Spawning | H | M |
| 11 | Burning time (fire protection shortening burns) | Attributes | H | M |
| 12 | Crafter crafting a map-extending recipe (post-process skipped) | Crafting and crafting hooks | H | M |
| 13 | `use_remainder` / `use_cooldown` on non-consumable uses, bows, tridents | Data components | H | M |
| 14 | `note_block_sound` on a head over a note block | Data components | H | M |
| 15 | `damage_source_properties` (e.g. turtle `#is_lightning`) | Loot: conditions and predicates | H | M |
| 16 | Loot reward given as one ID string or a tag | Advancements: rewards | H | M |
| 17 | Critical hit while blind or riding | Combat: attacks, weapons and blocking | H | M |
| 18 | Riptide spin hits a player or armor stand, sweeps | Combat: attacks, weapons and blocking | H | M |
| 19 | End gateway exit search through chunks that aren't full yet | Features | H | M |
| 20 | Ancient cities | Structures | H | M |
| 21 | Jigsaw pools, fallbacks, feature elements and processors written inline in a pack | Structures | H | M |
| 22 | Templates saved by older versions upgraded as they load | Structures | H | M |
| 23 | Structure mobs of types Calcite can't make yet (chest minecarts, villagers' kin, shulkers) | Generation pipeline | H | M |
| 24 | Pre-1.18 chunks generated down to the new bottom (below-zero retrogen) | Upgrading old worlds | H | M |
| 25 | Piston powered by quasi-connectivity (a block above powered), budded by a later update | Redstone | H | M |
| 26 | Target block hit by a snowball, egg, potion, wind charge or other non-arrow projectile | Redstone | H | M |
| 27 | Calibrated sculk sensor filtering vibrations by its input power | Redstone | H | M |
| 28 | Ravager walking through crops breaks them | Plants | H | M |
| 29 | Boat breaks a lily pad it hits | Plants | H | M |
| 30 | Written book on a lectern resolves its selectors, scores and NBT | Containers | H | M |
| 31 | Beehive blown up lets its bees out angry | Fire and explosives | H | M |
| 32 | Mob, item or cart through a nether portal; far chunks not loaded | Portals | H | M |
| 33 | ClientInformation in play | Serverbound packets | H | M |
| 34 | ResourcePack response in play | Serverbound packets | H | M |
| 35 | Second login with the same UUID kicks the first | Login, status, configuration and the player list | H | M |
| 36 | Hat layer toggled, broadcast to others | Login, status, configuration and the player list | H | M |
| 37 | Management server keys | server.properties | H | M |
| 38 | Bonus chest on a new world | Server lifecycle | H | M |
| 39 | fire_spread_radius_around_player | Game rules | H | M |
| 40 | Raid lost: all villagers dead or time out, raiders celebrate | Raids | H | M |
| 41 | Patrol raiders joining a nearby raid; raiders not despawning in a raid | Raids | H | M |
| 42 | Vindicators opening doors, witches healing raiders, ravagers keeping goals under a raider | Raids | H | M |
| 43 | Players colliding with the border and pushed in as it shrinks | World border | H | M |
| 44 | Villager levels up after enough trade experience | Villagers and traders | M | H |
| 45 | Witch drinks potions (fire resistance, water breathing, healing, speed) | Monsters: undead and common | M | H |
| 46 | Warden sonic boom at unreachable target; digs down when calm | Monsters: special | M | H |
| 47 | Wither shoots skulls at players and non-undead mobs, blue skulls | Bosses | M | H |
| 48 | Wither at half health: armor, arrow immunity, descent | Bosses | M | H |
| 49 | Natural spawning in other Nether biomes (hoglins, striders, ghasts, magma cubes) | Spawning | M | H |
| 50 | Natural water creature and fish spawning | Spawning | M | H |
| 51 | Natural patrol spawning | Spawning | M | H |
| 52 | Natural wandering trader spawning | Spawning | M | H |
| 53 | Pack recipes | Data packs, `/reload`, `/datapack`, registries | M | H |
| 54 | Strongholds' pieces, portal room and library | Structures | M | H |
| 55 | End cities and their ships (elytra frame, shulkers) | Structures | M | H |
| 56 | A new noise world: its spawn found and spawn chunks made | Dimension generators and presets | M | H |
| 57 | Sugar cane grows by water and breaks without it | Plants | M | H |
| 58 | Bed explodes when used in the Nether or End | Fire and explosives | M | H |
| 59 | Online-mode encryption and session authentication | Login, status, configuration and the player list | M | H |
| 60 | online-mode, prevent-proxy-connections, enforce-secure-profile | server.properties | M | H |
| 61 | keep_inventory on at death | Game rules | M | H |
| 62 | immediate_respawn on at death | Game rules | M | H |
| 63 | Respawn at a respawn anchor (charge used) | Respawn and death | M | H |
| 64 | Death in the Nether or End, respawn in the Overworld | Respawn and death | M | H |
| 65 | Switching to peaceful removes monsters | Difficulty | M | H |
| 66 | Banned or IP-banned player refused at login | Whitelist, bans and ops | M | H |
| 67 | Ban of an online player kicks them | Whitelist, bans and ops | M | H |
| 68 | Player in lava or fire blocks | Player survival basics | M | H |
| 69 | `players_sleeping_percentage` below 100 | Sleeping and beds | M | H |
| 70 | Flowing water pushing entities and items | Fluids | M | H |
| 71 | Creeper swelling and exploding by a player | Explosions | M | H |

## Sessions added for this map

| Session | What it runs |
|---|---|
| `raid-victory` | A raid of bad omen II on normal fought to its end: every wave and the bonus wave killed by the bot as they come, the raid won, hero of the village II given, `raid_win`, the celebration and the raid stopping |
| `looting` | Cows, zombies with shovels and skeletons with bows killed by a sword of looting III: `enchanted_count_increase`, `random_chance_with_enchanted_bonus`, held items' drop chances |
| `fortune` | Ores, ripe crops, leaves, gravel and a melon broken with fortune III tools: `ore_drops`, `binomial_with_bonus_count`, `uniform_bonus_count`, `table_bonus`, `limit_count` |
| `creeper-heads` | Creepers lit with flint and steel and a fire charge; a charged creeper's blast killing a zombie, a skeleton and a wither skeleton, one head dropped |
| `trees` | Bone meal growing 2x2 jungle, dark oak and pale oak, acacia, cherry, jungle, mangrove, azalea and huge crimson and warped fungi |
| `leaves-decay` | Placed oak, birch and spruce trees' logs removed, leaf distances spreading, leaves decaying and dropping saplings, sticks and apples |
| `fire-spread` | Fire spreading over planks, wool, a log and leaves and burning them away; eternal fire on netherrack; soul fire; fire going out on grass |
| `snow-ice` | Rain over a snowy plains area: snow settling but by a torch, a pond freezing from its edges, a cauldron filling, snow piling to 3 layers |
| `fluid-mixing` | Obsidian, cobblestone, stone and basalt made by water and lava; water sources forming between sources, lava ones not |
| `border-hurt` | The world border hurting the bot and a pig past it, a block placed inside and refused at its edge, the border shrinking and growing |
| `hero-discount` | A farmer's trades opened at full price, as a hero of the village and as a hero of level 5 |
| `zombie-doors` | A zombie on hard breaking an oak door down to reach a villager, who rises a zombie villager |
| `multiface-faces` | Vines, glow lichen (two faces), a sculk vein and a resin clump placed in survival |
| `end-portal-riders` | A minecart carrying a pig and a boat carrying a chicken through the end portal, riders kept |
| `bastion-placed` | `place structure` of a bastion remnant over 256 forced chunks of the plain world, its blocks and piglins |
| `trial-placed` | `place structure` of trial chambers over 256 forced chunks of the plain world, its blocks, spawners and vaults |
| `pack-enchantments` | A data pack's sword enchantment (added damage, after-hit damage, slowness, sound) and damage type, tagged to bypass armor and break armor stands, with its death message; its after-hit damage on an armor stand, a chestplate's on what wears it, a stand and a husk, and a zombie's own sword's on the bot and on itself |
| `weather-cycle` | Clear, rain and thunder each ending on its own with drawn durations, the rain fading; `advance_weather` off and on |
| `thunder` | A two-minute thunderstorm over 256 forced chunks: natural strikes, drawn to a lightning rod |
| `chunk-spawns` | The animals new chunks bring as they're made, 600 blocks from the plain world's saved chunks |
| `fox-food` | Foxes eating a golden apple, a chorus fruit and a honey bottle, their effects and the bottle left |
| `wolf-foxes` | A wild wolf hunting a fox |
| `sweep-pets` | A sweep sparing the bot's wolf and cat and hurting a pig; pets on their owner's team |
| `adventure-checks` | `can_break` with blocks, states and a block entity's `nbt`, the predicate's kept test, each stack's own and its copies', a stack given again starting anew, TNT keeping it, and an arrow's own and its pickup stack's, `can_place_on` with `nbt`, and flint and steel on TNT in adventure mode |
| `locked` | A chest, a barrel and a beacon with `lock` predicates, refused and opened |
| `shield-arrows` | A raised shield hit by an arrow in front, one behind and a snowball |
| `piglin-drops` | Hurt piglins letting go of a gold ingot and a golden apple in their off hands |
| `lectern-take` | A lectern's book taken by a click on its menu's slot, and thrown from it |
| `cart-droppers` | A dropper putting dirt into a chest minecart and a crafter putting sticks into a chest boat |
| `freeze-damage` | A blaze, a strider and a zombie frozen in powder snow, the first two hurt five times as much |
| `wither-roses` | A wither's kills leaving a wither rose on grass and dropping one on stone |

## Sessions added for the checklist

| Session | What it runs |
|---|---|
| `score-compare` | Two scores compared by each of `execute if score`'s and `unless score`'s operators and `matches`; a comparison's success stored |
| `random-reset` | A named random sequence drawn from, then reset by name and all at once, with a seed, with and without the world's seed and its name mixed in |
| `pillar-axis` | A bone block, a bamboo block and hyphae placed on each axis; the bamboo and hyphae stripped, keeping it |
| `mushroom-blocks` | Brown and red mushroom blocks and a stem placed against each other, faces hidden where they meet; the top one broken |
| `tall-flowers` | A lilac and a peony placed, bone meal dropping a copy of each, each broken from one half |
| `sprouts-blossoms` | Nether sprouts on nylium and grass, a red shrub and a spore blossom; the blossom falling, the sprouts on the nylium dropping as it goes, the rest sheared |
| `boat-woods` | A boat and a chest boat of each wood no other session uses, and a bamboo chest raft, ridden, opened and broken |
| `water-effects` | Pigs swimming with and without dolphin's grace; the bot's air under water with breath of the nautilus and after it ends |
| `trade-levels` | The trades of each profession no other session trades with, at levels 1 to 5 |
| `variant-eggs` | Spawn eggs carrying variant, collar and sound components for twelve mobs |
| `fishing-luck` | Fishing with a rod of luck of the sea III and lure III |
| `item-functions` | The loot functions no vanilla loot table uses, run by `item modify`; `tooltip_style`, `creative_slot_lock`, `weather_check` and `provides_pottery_pattern` |
| `bossbar-styles` | A boss bar set to each notched style and back |
| `corals` | Coral plants, fans and wall fans dying out of water and a waterlogged one living; dead corals placed |
| `wall-heads` | Each kind of head on a wall; the dragon's and the piglin's opening their mouths by power |
| `nether-vines` | Twisting and weeping vines grown by bone meal; the twisting vines' root broken, the rest falling |
| `snowy-soils` | Podzol and mycelium turned snowy and back; mycelium spreading onto dirt and dying under stone |
| `stem-fruit` | Ripe melon and pumpkin stems setting fruit, and turning back when it's taken |
| `dry-plants` | A dead bush, short dry grass grown tall, a firefly bush, nether roots, waterlogged mangrove roots, a cactus flower and a sulfur spike placed |
| `pane-grates` | Stained glass panes joining tinted glass; a copper grate and a heavy core waterlogged; chains; crying obsidian |
| `glazed-pistons` | Glazed terracotta pushed and left by a sticky piston, not dragged by slime, and placed facing the bot |
| `leaf-kinds` | Azalea, cherry, flowering azalea, pale oak, spruce and poplar leaves decaying away from logs; placed leaves staying |
| `growth-particles` | The particles only these send: a baby fed, its growth paused and reset, a decorated pot filled, a pig hit and one killed by a sculk catalyst |
| `nether-water` | A water bucket emptied on the Nether's roof, boiling away |
| `hot-cube` | A sulfur cube wearing a magma block hurting the bot on contact |
| `crafter-specials` | Crafters making music disc 5 from fragments and a decorated pot from sherds |
| `lingering-throw` | A lingering potion of poison thrown at the ground by a pig, its cloud poisoning it |
| `cartographer-maps` | Cartographers' trades at levels 2 and 3, with their explorer maps |

## Entities

### Kept-as-NBT types, markers, interactions and displays (entities.md)

| Behaviour | Sessions |
|---|---|
| Mannequin summoned, ticked, hurt and killed like a living entity (physics, equipment, effects) | `mannequins` |
| Mannequin's profile resolved for its skin, `fetchprofile`'s summon click | `mannequins` |
| Mannequin's pose, hidden layers, main hand, immovable, description | `mannequins` |
| Kept-NBT entities seen by selectors, `/data`, `/kill`, `/tp`, collisions and explosions | `mannequins` (partly: mannequins by selectors, `/data` and `/kill`) |
| Marker summoned with data, merged and read, never sent to clients | `markers`, `lids` |
| Marker found by selectors, `execute as/at`, teleported, killed | `markers` |
| Marker riding a pig; a pig refusing to carry a marker | `markers` |
| Spawner of markers counting those about it | `display-slots` |
| Interaction hit and used, its attack/interaction records, `execute on attacker/target` | `interactions` |
| Interaction's `response` flag, narrowed box, hit skipping the rest of an attack | `interactions` |
| Block display state, transformation (quaternions, axis-angle, matrices), interpolation, teleport duration | `displays`, `display-slots` |
| Item display item, context, shadow, `contents` slot set and cleared | `displays`, `display-slots` |
| Text display styled text, flags, selectors resolved in its text | `displays`, `display-slots` |
| Display riding a pig, displays teleported and killed | `displays`, `mannequin-riders` |

### Passive animals (entities.md)

| Behaviour | Sessions |
|---|---|
| Cows and sheep fed wheat, in love, breed, baby grows, orbs dropped | `feed` |
| Sheep sheared (lamb refused), sheep dyed | `shearing`, `saddles`, `dispense-entities` |
| Sheep wool colour inherited by the lamb | `feed` (partly: one pair) |
| Sheep eating grass and regrowing wool | `farm`, `plains` (partly: only if a spawned sheep grazes in the window) |
| Cow milked with a bucket | `shearing`, `goats` |
| Mooshroom stew and suspicious stew, flower fed, sheared into a cow | `shearing`, `flowered`, `dispense-entities` |
| Mooshroom variant swapped by lightning | `lightning` |
| Mooshroom strolls scored over mycelium | `mooshrooms`, `mooshroom-mycelium` |
| Mooshroom breeding (brown calf chance) | none |
| Pig saddled, shorn of saddle, ridden with carrot on a stick | `saddles`, `steered`, `mounted` |
| Pig fed a carrot plays its sound variant's eating sound | `pig-eat` |
| Pig struck by lightning becomes a zombified piglin | `lightning` |
| Chicken lays eggs on its timer | `farm`, `crops` |
| Thrown eggs hatch chicks, cold/warm egg variants | `egg-throws` |
| Pig and chicken breeding (carrots, seeds) | none |
| Farm animals' biome variants on spawn (temperate, warm, cold) | `farm` |
| Rabbit hops, strolls, flees players, wolves and monsters | `rabbits`, `rabbit-wolf`, `rabbit-husk` |
| Rabbit breeding (variant drawn) and crop raiding | `rabbit-breed`, `rabbit-garden` |
| Killer bunny attacks | `killer-bunny` |
| Polar bear strolls, defends cub, warns, attacks when hit | `polar-bears`, `polar-cub`, `polar-anger`, `polar-hit` |
| Fox strolls, perches, sleeps sheltered by day, kept awake | `foxes`, `fox-sleep`, `fox-stand` |
| Fox stalks and pounces on chickens | `fox-hunt` |
| Fox picks sweet berries, picks up and spits items, eats from its mouth | `fox-berries`, `fox-items`, `fox-eat` |
| Fox eating food with effects (golden apple, chorus) or a use remainder | `fox-food`, `fox-eats` |
| Fox flees untrusted players; bred kit trusts the breeder; spawn-egg kit | `fox-flee`, `fox-breed`, `fox-kit` |
| Rabbits and foxes walking on / climbing out of powder snow | `snow-walkers`, `mob-seats` |
| Panda genes (lazy, playful, aggressive, brown), eating, sneezing, rolling | `pandas`, `panda-eat`, `panda-babies` |
| Panda breeding needs bamboo nearby; aggressive pandas retaliate | `panda-breed`, `panda-hurt` |
| Panda worried in thunderstorms | none |
| Goat strolls, falls safely, milked, tempted and bred | `goats`, `goat-breed` |
| Goat long jump, ram, horn dropped on hitting stone | `goat-jump`, `goat-ram`, `goat-horn` |
| Turtle strolls, swims, returns to water, baby grows and drops scute | `turtles` |
| Turtle breeding and egg laying at home | `turtle-breed` |
| Turtle eggs crack and hatch, trampled by mobs | `turtle-eggs`, `zombie-eggs`, `eggs`, `eggs-kept` |
| Frog strolls, croaks, long jumps, swims; tongue eats slimes and magma cubes (froglight) | `frogs`, `frog-tongue` |
| Frog breeding and frogspawn; tadpoles fed, grow, bucketed | `frog-breed`, `tadpoles` |
| Armadillo rolls up when scared or hit, unrolls, brushed for scutes, breeds | `armadillo`, `brush`, `armadillo-love`, `spider-armadillo`, `armadillo-roll` |
| Armadillo leashed or riding still rolling up | `armadillo-leashed` (partly: leashed, not riding) |
| Sniffer sniffs, digs seeds; breeding, egg hatching | `sniffers`, `sniffer-breed` |
| Camel sits and stands, breeds, is ridden and dashes | `camels`, `camel-breed`, `camel-ride` |
| Bee wanders, finds flowers, pollinates and grows crops, enters and leaves hives | `beeflight`, `beehome`, `hives`, `hive-fire` |
| Bee anger: hive broken, hit bee alerts others, sting poisons and the bee dies | `hivebreak`, `beealert`, `bee-sting` |
| Bee nectar drips, fall, leashed bee's home | `bees`, `beetied` |
| Bee riding, ridden or leashed going into its hive | `bee-hive-riders` |
| Chicken jockey's chicken despawning far away and dropping 10 XP | `chicken-jockey` (partly: the 10 XP, not the despawning) |

### Tameables (entities.md)

| Behaviour | Sessions |
|---|---|
| Wolf tamed with bones, sits and stands on use | `wolf-tame` |
| Wolf begs for a bone | `wolf-beg` |
| Wild wolves hunt sheep and rabbits; skeletons flee wolves | `wolves`, `rabbit-wolf` |
| Wild wolves hunt foxes | `wolf-foxes`, `wolf-fox` |
| Wolves angered by a hit alert the pack | `wolf-anger` |
| Tame wolf defends owner, attacks owner's target, follows and teleports to owner | `wolf-defend`, `wolf-tame` |
| Wolf breeding, collar colours mixed, sound variant drawn | `wolf-breed` |
| Wolf collar dyed | `wolf-tame`, `wolf-breed`, `collar-dyes` |
| Wolf armor put on, worn by hits, repaired with scute, sheared off | `wolf-armor` |
| Wolf shakes itself dry | `wolf-shake` |
| Wolf avoids llamas, llama spits at wolf | `llama-wolf` |
| Wolf variant by biome | `wolves` (partly: one biome) |
| Cat tempted, crouches, begs, flees moving player | `cats` |
| Cat tamed with fish, collar dyed, healed | `cat-tame`, `collar-dyes` |
| Cat sits on beds, furnaces, chests; lies on beds | `cat-blocks`, `cat-lie` |
| Cat sleeps with owner, morning gift | `cat-relax` |
| Cat breeding | `cat-breed` |
| Cats scare creepers and phantoms | `creeper-cats`, `phantom-cats` |
| Ocelot tempted, flees, trusts, hunts chickens | `ocelots`, `ocelot-trust` |
| Parrot flies, wanders to leaves, follows and imitates mobs | `parrots`, `parrot-egg` |
| Parrot tamed with seeds, sits; cookie kills it | `parrot-tame` |
| Parrot lands on shoulder, leaves in water or powder snow, shoulder race | `parrot-shoulder`, `parrot-snow`, `parrot-race` |
| Turning spectator lets shoulder parrots off and takes a rider off its vehicle; dying lets them off | `spectator-shoulders` |
| Parrot dances to a jukebox | none |
| Llama strolls, spits when hit, caravans, chest, fed hay | `llamas`, `llama-spit`, `llama-caravan`, `llama-chest` |
| Llama tamed by riding | none |
| Trader llamas: spawned with a wandering trader, defend it, despawn with it | none |
| Llama breeding with a trader llama | `llama-trader-breed` |
| Llama fall damage and passing it to riders | `llama-fall` (partly: no riders) |
| Player's sweep attack sparing own pets; pets on the owner's team | `sweep-pets`, `sweep-wild-wolf`, `wolf-team` |

### Equines (entities.md)

| Behaviour | Sessions |
|---|---|
| Wild horse ridden, bucks rider, tamed by temper | `mounted` |
| Horses fed: heal, temper, grow, love; stick makes donkey mad | `horsefeed` |
| Horse breeding: coats and markings, horse with donkey makes mule, llama strength; mule sterile | `horse-breed` |
| Saddle, horse armor and carpets put on by use | `horse-gear`, `horseinv` |
| Horse and donkey inventory menus, chest on donkey | `horseinv`, `donkeychest` |
| Horse ridden and steered, jump strength leaps, movement corrected | `leaps`, `steered` |
| Horses graze, neigh, idle; foal; donkey with chest | `plains`, `pack` |
| Horse step sounds on wood vs snow | `snowstep` |
| Unsteered riders thrown off by horses | `bucking` |
| Zombie horse fed, ridden, carrying a zombie | `horsefeed`, `steering`, `bucking`, `nightmares-normal` |
| Skeleton horse in water; skeleton trap springs horsemen | `skeleton-trap` |
| Skeleton horse's own hurt and death sounds | `skeleton-horse-hurt` |
| Skeleton horse put on a lead | `undead-horses` |
| Foal follows its parent | `foal-mommy` |
| Four-point (quad) leash on horses held by a happy ghast | `happy-ghast-leash` |
| Horse eating sends the `eat` game event | none |
| Horse body armor wear | `body-armor-wear` |
| Zombie horse body armor shielding it from the sun | `undead-horses` |
| Camel husk fed, kept, refusing leads while ridden by a husk | `camel-husks` |

### Golems and helpers (entities.md)

| Behaviour | Sessions |
|---|---|
| Iron golem targets monsters (not creepers), attacks, tosses | `golems`, `golem-thorns` |
| Iron golem repaired with ingots, cracks change | `golem-repair` |
| Iron golem and snow golem built from blocks and pumpkins | `golem-build` |
| Iron golem summoned by panicking villagers | `golem-call` |
| Iron golem offers a poppy to villagers and copper golems | none |
| Snow golem throws snowballs, leaves snow trail | `snow-golems` |
| Snow golem sheared of its pumpkin | `snow-golem-shear`, `dispense-entities` |
| Snow golem melting in warm biomes and rain | none |
| Copper golem built, carries items between copper chest and chests | `copper-golems`, `golem-cats` |
| Copper golem antenna poppy sheared; statue, weathering, waxing | `copper-golem-shear`, `golem-statue`, `golem-loot` |
| Allay likes a player, fetches matching items, hears note blocks, dances | `allays`, `allay-notes` |
| Allay duplicated with amethyst shard, cooldown | `allay-dupe` |
| Happy ghast tempted, floats near home | `happy-ghasts` |
| Happy ghast healing in the clouds | `ghast-clouds` |
| Happy ghast in harness ridden and steered, goggles | `happy-ghast-ride` |
| Ghastling tempted, follows, grows; dried ghast hydrates | `ghastlings`, `douse`, `growth` |
| Happy ghast holding leashes (quad pull), its own leash distances | `happy-ghast-leash` |
| Still happy ghast solid to other entities | `happy-ghast-solid` |
| Leashing happy ghasts, allays, iron, snow and copper golems | `golem-leads`, `happy-ghast-leash` |
| Dispenser putting a harness on a happy ghast | `dispense-harness` |

### Water and ambient (entities.md)

| Behaviour | Sessions |
|---|---|
| Cod swim, flee players, school, flop on land and drown | `cod` |
| Salmon sizes, schooling cap, bucketed | `salmon`, `fishing` |
| Tropical fish variants, schooling, bucketed with pattern | `tropical-fish`, `fish-buckets` |
| Pufferfish puffs up and stings players and mobs | `pufferfish`, `puffer-fearless` |
| Squid swims, inks and flees; glow squid ink and darkening | `squid`, `guardian-squid`, `squid-hoe` |
| Dolphin fed fish seeks treasure, baby grows, retaliates, dries out on land | `dolphin`, `dolphin-treasure` |
| Dolphin follows a ridden boat or nautilus | `dolphin-boats`, `dolphin-nautilus` |
| Dolphin gives dolphin's grace to a swimming player | none |
| Dolphin plays with dropped items | none |
| Axolotl plays dead, hunts fish, dries out; variants | `axolotls` |
| Axolotl walking only to source water | `axolotl-flowing` |
| Axolotl bred with tropical fish bucket, baby bucketed | `axolotl-breed` |
| Axolotl hunts guardians, hurt by spikes | `guardian-axolotl` |
| Axolotl gives regeneration to a player after a kill | none |
| Bat roosts, wakes, flies | `bats` |
| Nautilus swims, tempted, tamed with pufferfish, charges when hit | `nautiluses`, `nautilus-fight` |
| Zombie nautilus burns in sun, armor shields it | `zombie-nautiluses` |
| Nautilus saddled, armored, ridden, dash; bred tame | `nautilus-ride`, `nautilus-breed` |
| Dolphin, squid and glow squid spawn egg on own kind makes a baby | `egg-babies-488` |

### Villagers and traders (entities.md)

| Behaviour | Sessions |
|---|---|
| Villager idles, strolls, looks at players | `villagers`, `villager` |
| Villager claims a bed, sleeps, wakes at day, woken when hurt | `villagers`, `sleep`, `asleep`, `sleep-hurt` |
| Villager takes and loses a profession at a job site, yields a site | `professions`, `yield` |
| Villager works at its job site and restocks | `work` |
| Farmer harvests, plants, bone-meals; makes bread, composts | `harvest`, `compost` |
| Villager picks up wanted items, shares food with others | `pickup`, `throws` |
| Villagers open doors on their way | `doors` |
| Villagers meet at the bell; babies play tag | `meet`, `tag` |
| Homeless villagers seek a bed or village | `homeless` |
| Bell rung makes villagers hide | `bell` |
| Villagers breed with food and free beds | `breed` |
| Villager panics at zombies and illagers | `villager-panic`, `vindicated`, `pillaged`, `golem-call` |
| Gossip: hurt by player, spread between villagers, witnesses of a murder | `villager`, `hearsay`, `witnesses`, `anvil-witnesses` |
| Unhappy head shake for no trades or babies | `villager` |
| Trading in merchant menu, offers made, prices updated on hit | `villager`, `shows` |
| Trade sets with enchanted, dyed, random-effect items | `enchanted`, `dyed` |
| Each profession's offers at levels 1 to 5 | `trade-levels`, `cartographer-maps` |
| Villager levels up after enough trade experience | none |
| Villager holds up trades for the held item | `shows` |
| Cured zombie villager's discount on trades | `cure` (partly: gossip only, no trades opened) |
| Hero of the village gifts | `hero-gifts` |
| Hero of the village trade discount | `hero-discount`, `villager-hero` |
| Villager struck by lightning becomes a witch | `lightning` |
| Villager killed by zombie or drowned may become a zombie villager, keeping trades | `zombie-convert`, `zombie-convert-hard`, `drowned-villager` |
| Villager spawn egg on a villager makes a baby; `villager/variant` component | `egg-babies-488` |
| Cartographer's exploration map trade | `cartographer-maps` |
| Villager gives a trade-updated sound when its trader hurts it | `villager-hero`, `trader-hurt` |
| Wandering trader offers, drinks invisibility at night and milk at day, flees | `wandering-trader` |
| Wandering trader despawn timer | none |

### Monsters: undead and common (entities.md)

| Behaviour | Sessions |
|---|---|
| Zombie targets player, chases, hits, sets alight when burning | `zombie`, `zombie-fire`, `hurt-save` |
| Zombie with weapon enchantments, mace smash, spear charge | `zombie-sword`, `zombie-mace`, `zombie-spear`, `spear-villager` |
| Zombie reinforcements on hurt | `reinforcements`, `zombie-reinforce` |
| Zombie picks up loot and better gear | `zombie-loot` |
| Zombie hunts villagers, stomps turtle eggs, moves through village | `mob-targets`, `zombie-eggs`, `village-zombie` |
| Zombies burn in daylight; helmets shield and wear; water and shade protect | `daylight`, `skeleton-sun` |
| Zombie drowns into a drowned; husk into a zombie | `drowned`, `husks` |
| Zombies, husks, drowned breaking doors on hard | `zombie-doors` (partly: zombies only), `zombie-doors-489` |
| Zombie family and illagers targeting wandering traders | `drowned-axolotls` (partly: a zombie, not illagers) |
| Baby zombie and chicken jockeys | `jockeys`, `steering`, `riding` |
| Husk hunger on hit | `husks` |
| Drowned swims, seeks beach, throws trident, kills villager | `drowned`, `tridents`, `drowned-villager`, `conduit` |
| Drowned hunting axolotls; ignoring other drowned when hurt by them | `drowned-axolotls` |
| Zombie villager idles, cure with golden apple and weakness, gear kept | `zombie-villager`, `cure`, `cure-kept`, `igloo` |
| Baby zombie villager voice pitch | `drowned-axolotls` |
| Skeleton draws, shoots, strafes; enchanted bow | `skeleton`, `skeleton-bow`, `night`, `bow-death` |
| Skeleton freezes into a stray in powder snow | `freezing` |
| Bogged and parched shoot effect arrows; bogged sheared | `bogged`, `bogshear` |
| Wither skeleton melee wither, flaming bow; fights piglins | `withered`, `withered-piglins` |
| Creeper chases, swells, explodes (charged, with effects) | `creeper`, `blasts`, `lightning` |
| Creeper ignited with flint and steel or a fire charge | `creeper-heads`, `creeper-lit` |
| Charged creeper kill drops the victim's head | `creeper-heads`, `creeper-lit` |
| Creeper swell from falling; creeper refusing goats as targets | `creeper-lit` (partly: goats, not the fall) |
| Spider climbs walls, bites; bane slows it | `spider`, `bane`, `webs` |
| Spider jockey and rider seating | `riding`, `steering`, `spawner-gear`, `mob-seats` |
| Cave spider poisons | `caves` |
| Witch strolls and throws harmful potions | `witch`, `witch-throw` |
| Witch drinks potions (fire resistance, water breathing, healing, speed) | none |
| Slime hops, attacks, splits on death | `slime`, `split`, `split-rider`, `lifted` |
| Phantom circles, swoops, bites, flees cats | `phantoms`, `phantom-cats`, `nightmares` |
| Phantom flap game event | none |
| Undead in powder snow still burning in sunlight | none |
| Endermite and silverfish; silverfish wake friends and enter stone | `silverfish`, `silverfish-kept`, `mites`, `mob-targets` |
| Giant stands, sinks | `giants` |

### Monsters: special (entities.md)

| Behaviour | Sessions |
|---|---|
| Enderman stared at, teleports, angry; forgives on death or keeps grudge | `enderman`, `ender-forgive`, `ender-grudge`, `ender-hit` |
| Enderman dodges arrows, burning hurts teleport it | `ender-arrows`, `douse` |
| Enderman takes and places blocks; drops carried block | `enderman`, `night`, `enderman-drop` |
| Enderman hunts endermites | `mob-targets` |
| Enderman riding a boat hit by projectiles | `mob-seats` |
| Shulker peeks, finds attachment, teleports when hurt | `shulkers` |
| Shulker not moved by flowing water | `shulker-current` |
| Shulker bullets home and levitate; shulker hit by bullet splits | `shulkerbullets`, `shulker-split`, `bullet-hit` |
| Shulker scaled by attribute | `shulker-scale` |
| Shulker opening pushes non-player entities | `shulker-rides` |
| Shulker riding or dismounting; teleport while riding | `shulker-rides` |
| Shulker spawn egg colour | `shulker-rides`, `variant-eggs` |
| Guardian beams and bites players and squid; elder gives mining fatigue | `guardians`, `elders`, `guardian-squid` |
| Breeze slides, shoots wind charges, long jumps; deflects projectiles | `breezes`, `breeze-deflect` |
| Warden hears vibrations, sniffs, roars, attacks, darkness | `wardens` |
| Warden emerges from shrieker | `warden-summon`, `sculk-shriek` |
| Warden sonic boom at unreachable target; digs down when calm | none |
| Creaking freezes when watched, heart spawns and protects it | `creakings`, `creaking-heart`, `creaking-hits` |
| Sulfur cube tempted, swallows items, sheared, fused TNT | `sulfur-cubes`, `sulfur-swallow`, `sulfur-fuse`, `sulfur-dispense` |
| Sulfur cube wearing a block takes its archetype (a magma block's hurts on contact) | `hot-cube` |
| Baby sulfur cube growing to size 2; sulfur cube split count | `sulfur-grow` |
| Vex flies through blocks, charges; bound vex starves | `vexes`, `vexbound` |

### Nether mobs (entities.md)

| Behaviour | Sessions |
|---|---|
| Piglins attack players without gold armor, anger shared | `piglins` |
| Piglin admires gold, bartering drops, picks up gold, distract advancement | `barter`, `piglin-shiny` |
| Piglin crossbow and spear attacks | `piglin-crossbows`, `piglin-spears` |
| Piglins hunt hoglins and celebrate | `piglin-hunt` |
| Baby piglins ride baby hoglins | `piglin-ride` |
| Piglins angered by opened chests and broken gold | `piglin-guard` |
| Piglin hurt dropping its off-hand item; full inventory throwing items | `piglin-drops` (partly: off hand, not a full inventory) |
| Piglins avoid soul fire, zombified piglins and repellents | none |
| Piglin brute attacks and shares anger | `brutes`, `brute-kill` |
| Piglins and brutes zombify outside the Nether | `piglins`, `brutes` |
| Zombified piglins angered, alert others, despawn | `zpiglins` |
| Zombified piglins forgetting anger together when it resets | none |
| Zombified piglins spawn from nether portals | `portal-piglins` |
| Hoglin attacks and throws, baby retreats; zombifies into zoglin | `hoglins`, `zoglins` |
| Hoglin bred with crimson fungus; avoids warped fungus | none |
| Zoglin attacks anything; shield blocks its throw | `zoglins`, `zoglin-shield` |
| Strider on lava, cold on land, jockey, ridden with fungus on a stick | `striders`, `strider-ride` |
| Strider breeding | `strider-breed` |
| Ghast floats, shoots fireballs; reflected fireball kills it | `ghasts`, `ghast-reflect` |
| Blaze volleys of small fireballs; hurt by snowballs and water | `blazes`, `snowballs`, `douse` |
| Magma cube hops, splits | `magmacubes`, `frog-tongue` |

### Illagers (entities.md)

| Behaviour | Sessions |
|---|---|
| Vindicator axes players, targets grown villagers | `vindicators`, `vindicated` |
| Johnny vindicator attacks everything; named "Johnny" | `johnny` |
| Illagers avoid creakings | `johnny` |
| Pillager charges and shoots crossbow (piercing, multishot) | `pillagers`, `piercing`, `multishot`, `pillaged` |
| Pillager crossbow loaded with a firework rocket | `pillager-rockets` |
| Patrol leader with ominous banner; patrol walking and holding ground | `leaders`, `patrol` |
| Evoker summons vexes, casts fangs, wololo sheep | `evokers`, `evoked`, `evoker-vexes` |
| Ravager charges, roars, breaks leaves; stunned by shield | `ravagers`, `ravaged`, `ravager-shield`, `ravager-stand` |
| Illusioner invisibility, blindness, mirror images, bow | `illusioners` |

### Bosses (entities.md)

| Behaviour | Sessions |
|---|---|
| Wither built from soul sand and skulls, invulnerable charge, boss bar, spawn explosion | `wither` |
| Wither breaks blocks when hurt; death drops star and XP | `wither-death` |
| Wither spawn egg; ender dragon spawn egg with parts | `spawn-egg-bosses` |
| Wither shoots skulls at players and non-undead mobs, blue skulls | none |
| Wither at half health: armor, arrow immunity, descent | none |
| Ender dragon parts hit, damage split, knockback, takes off at a quarter | `dragon`, `dragon-parts`, `dragon-quench` |
| Dragon healed by end crystals | `dragon`, `fight-crystal` |
| Dragon flight path, landing, scanning, taking off | `dragon-flight`, `dragon-griefing` |
| Dragon wing and head strikes on mobs and players | `dragon-strikes`, `dragon-charge`, `dragon-thorns` |
| Dragon breath on the podium, charge, strafe with fireballs | `dragon-breath`, `dragon-charge`, `dragon-strafe`, `dragon-fireball` |
| Dragon breaks blocks it flies through | `dragon-griefing` |
| Dragon death: rise, XP, end of fight | `dragon-death`, `fight-kill` |
| Dragon fight: arena scan, exit portal, boss bar, new dragon | `fight`, `fight-bar`, `fight-kill` |
| Crystal destroyed hurts dragon; respawn with crystals; respawn aborted | `fight-crystal`, `fight-respawn`, `fight-abort` |
| Dragon `/kill` via command | `dragon-command-kill`, `dragon-kill-command` |
| Dragon flying into unloaded chunks; strafe target gone | none |

### Shared mob mechanics (entities.md)

| Behaviour | Sessions |
|---|---|
| Mobs pick up loot and swap to better gear | `zombie-loot`, `pickup`, `fox-items`, `dispense-entities` |
| Equipment drop chances on death | `cure-kept`, `spawner-gear`, `leaders`, `vexbound` |
| Equipment and enchantments by difficulty on spawn | `night`, `night_hard` |
| Name tags; named spawn egg | `naming`, `stand-use` |
| Spawn egg on its own kind makes a baby | `naming`, `fox-kit`, `horse-breed`, `egg-babies-488` |
| Leads: leashing, walking, breaking, knots, tying mobs to mobs | `leads`, `knots`, `leashwalk`, `boat-leads` |
| Golden dandelion age lock | `agelock`, `growth-particles` |
| Hurt, knockback, panic, death loot and XP | `attack`, `sweep`, `enchant`, `seeded` |
| Fall damage immunity of `#fall_damage_immune` mobs | `immune-falls` |
| Drowning, suffocating, cramming, pushing | `drown`, `walls`, `cram`, `huddle` |
| Burning in fire, lava, soul fire, campfire; water puts out | `burning`, `stepped`, `douse` |
| Conversions (drowned, husk, stray, zoglin, zombified piglin, witch) | `drowned`, `husks`, `freezing`, `zoglins` |
| Mobs in cobweb, berry bush, honey, bubble columns, powder snow | `webs`, `bushes`, `honey`, `bubbles` |
| Hurt-by target and alerting others | `zpiglins`, `wolf-anger`, `beealert`, `panda-hurt` |
| Thorns on mobs hitting each other | `villager-thorns`, `golem-thorns`, `spear-thorns`, `arrow-thorns`, `dragon-thorns`, `wind-mob-thorns` |
| Wolf armor worn by hurts it doesn't absorb (magic, thorns, wither) | none |
| `/item` and `/loot` on villager, piglin, pillager and horse inventories | `mob-slots`, `item-entity-slots` |
| Spawn egg variant components (wolf, cat, fox, parrot, llama, horse) and predicates on them | `egg-variants`, `variant-eggs` |
| Conversion with an omen effect | `omen-convert` |
| Mob despawning at random far from players | `zpiglins` |
| Instant despawn beyond 128 blocks | none |

### Non-mob entities (entities.md)

| Behaviour | Sessions |
|---|---|
| Items dropped, thrown, sliding, floating, merging, picked up | `items`, `items_saved`, `dig_drops` |
| Item summoned without a stack discarded | `item-empty` |
| Soul sand slowing mobs, items and orbs by the block below their feet | `soul-sand-above`, `soul-sand-items` |
| Item despawning on age | `riding` (partly: one stick) |
| Items taken by hoppers and hopper minecarts | `hopper-entities`, `hopper-minecarts` |
| Items burning in fire and lava cauldrons | `cauldrons`, `cart-spill` |
| XP orbs split, follow, mend, merge | `orbs`, `xp-bottles`, `feed` |
| Arrows: fly, stick, pick up, pierce, hit entities and blocks | `arrows`, `arrow-blocks`, `arrow-targets`, `arbalistic` |
| Arrows hitting boats, minecarts and TNT minecarts | `arrow-vehicles` |
| Arrows off the world border | `arrow-border` |
| Tipped and spectral arrows | `tipped`, `spectral-arrows`, `dosed` |
| Bow and crossbow shots by players | `bow-shots`, `crossbow-shots`, `kill-blows` |
| Snowballs, eggs, bottles o' enchanting hit entities and ground | `snowballs`, `egg-throws`, `xp-bottles` |
| Splash and lingering potions; area effect clouds | `splash`, `linger`, `bottle-fill`, `lingering-throw` |
| Non-arrow projectiles hitting blocks (bells, targets, pots, chorus, dripleaf) | `thrown-blocks`, `charge-blocks` |
| Fireworks hitting blocks running the block's inside effects | `rocket-blocks` |
| Projectile enchantment spawn and hit-block effects | `enchant-inline`, `enchant-inline-spawned`, `enchant-spawned-blocked` |
| Tridents thrown, loyalty, dropped, riptide, channeling | `trident-throws`, `trident-loyalty`, `riptide`, `channeling` |
| Ender pearls teleport, endermite chance | `select`, `mites` |
| Eyes of ender fly and drop | `eyes`, `eye-throws` |
| Fishing bobber cast, hooks entities, reels | `rod-casts`, `rod-hooks`, `hook-border`, `arrow-riders` |
| Fireworks launched, boost gliding, explode | `rocket-launches`, `rocket-bursts`, `crossbow-rockets`, `glide-boost` |
| Wind charges burst; projectiles redirect wind charges and fireballs | `wind-deflect`, `wind-redirect`, `blasts`, `mace-wind` |
| Falling blocks land, break, harden, anvils hurt, dripstone falls | `falling` |
| Falling block with `TileEntityData` | `landing-data` |
| TNT primed by redstone, chain, fire arrows; explodes | `tnt`, `honey` |
| End crystals: invulnerable, broken, explode | `crystals`, `sculk-lids` |
| Armor stands fall, slide, pose, burn, break, items swapped | `stands`, `stand-hits`, `stand-use` |
| Armor stand pushing minecarts | `cart-stand-loot` |
| Item `entity_data` applied to placed armor stands, frames, paintings | `entity-data-items` (partly: armor stands and an item frame) |
| Paintings placed (variant drawn), item frames and glow frames, rotation, popping | `hanging`, `framed-maps` |
| Lightning: fire, rods, copper scraping, strikes mobs | `lightning`, `channeling` |
| Leash knots | `knots`, `world-commands` |
| Ominous item spawner drops | `trial-pair` |
| Evoker fangs, llama spit, shulker bullets, wither skulls | `evokers`, `llama-spit`, `bullet-hit`, `wither-skulls` |
| Cushions placed, sat on, broken, burnt | `cushions`, `cushion-blocks` |
| `/tp` of knots, frames, paintings, lightning to another dimension | `tp-dimension-hanging` |

### Riding and vehicles (entities.md)

| Behaviour | Sessions |
|---|---|
| Mob riders steering their mount (skeleton on spider, zombie on chicken) | `steering`, `riding`, `salmon-wolf`, `camel-mob-rider` |
| Riders that don't steer; mounts throwing them off | `riding`, `bucking` |
| Riders seated at their attachment points | `riding`, `camel-ride`, `camel-husks`, `mob-seats` |
| Mounts dismounting riders underwater | `bucking` |
| Happy ghast, ravager and strider dismounting underwater; players on such mobs | none |
| `/ride` mount and dismount and its refusals | `ride-save`, `spear-ride`, `arrow-riders`, `markers`, `mannequin-riders` |
| Player's vehicle saved with it and restored on join | `ride-save`, `ride-back`, `mannequin-back`, `ride-clash-back` |
| Player steering saddled mobs | `steered`, `strider-ride`, `camel-ride`, `nautilus-ride` |
| Boats: placed, ridden, paddled, dismount spot, broken | `boats`, `poplar-boats`, `boat-woods` |
| Passengers of boats in water only above the boat (burning, not put out) | `boat-dry`, `boat-dry-player` |
| Mobs in boats with their jumping goals off | `boat-goals` |
| Chest boats, chest and hopper minecarts broken, spilling what they hold | `chest-discard`, `cart-spill` |
| Boat picking up mobs it touches; mobs kept off boats | none |
| Minecarts: ridden, powered rails, taking mobs in, collisions, new behaviour | `minecarts`, `new-minecarts`, `furnace-minecarts` |
| Leashing riders makes them get off | `leash-riders` |
| Riders let off where they sat when what they ride, or what rides them, is broken or killed | `ridden-break`, `rider-break`, `crystal-riders`, `kill-riders`, `falling-rider` |
| A mob never looking at its own passenger | `rider-look` |
| Splash and swim sounds as loud as the one steering moves | `player-steered-splash`, `steered-splash`, `steered-swim` |
| Riders knocked off by spear charge | `spear-dismount`, `spear-unseat` |
| Splitting slime ejects rider | `split-rider` |
| `/tp` of a ridden entity in the same dimension | `entity-tp`, `tp-riders` |
| Vehicle with passengers through a nether or end portal | `portal-riders`, `end-portal-riders` |
| `/tp` to another dimension of an entity with passengers | `tp-riders` |
| Vehicle through end portal without riders | `portal-carts` |
| Wardens, dragons, lightning, ominous item spawners refusing to ride | none |

### Spawning (entities.md)

| Behaviour | Sessions |
|---|---|
| Natural creature spawning on grass and mycelium, variants by biome | `farm`, `plains`, `mooshrooms`, `pack` |
| Natural monster spawning at night, packs, equipment by difficulty | `night`, `night_hard`, `nightmares-normal` |
| Natural spawning in structures (fortress) | `fortress-spawns` |
| Natural spawning in other Nether biomes (hoglins, striders, ghasts, magma cubes) | none |
| Natural water creature and fish spawning | none |
| Underground water spawning (glow squid, axolotls in lush caves) | none |
| Ambient spawning (bats) | none |
| Chunk-generation spawning of creatures | none |
| Frogs, camels, axolotls, turtles, bees spawning naturally | none |
| Monster spawner ticking, spawn rules, custom rules, equipment, passengers | `spawners`, `spawner-kinds`, `spawner-rules`, `spawner-gear`, `spawn-boats` |
| Spawner in water (guardians) | `spawner-guardians` |
| Spawner minecart | `spawner-cart` |
| Trial spawners, rewards, cooldown, two players, ominous | `trial-spawners`, `trial-pair`, `trial-pair-mate` |
| Spawn egg on a spawner | `spawn-eggs` |
| Spawn egg on a trial spawner | `odd-spawns` |
| Spawn eggs placing mobs, all kinds; bosses | `spawn-eggs`, `spawn-egg-kinds`, `spawn-egg-bosses`, `egg-land`, `egg-load` |
| Mob buckets let out (fish, axolotl, tadpole, sulfur cube) | `fish-buckets`, `spawn-egg-kinds`, `sulfur-dispense` |
| Phantoms spawning over sleepless players | `nightmares`, `nightmares-normal` |
| Cats spawning in villages | `village-cats` |
| Cats spawning at swamp huts | none |
| Village siege zombies | `siege` |
| Natural patrol spawning | none |
| Natural wandering trader spawning | none |
| Zombified piglins from nether portals | `portal-piglins` |
| Jockeys made on spawn (chicken, spider, strider) | `jockeys`, `striders`, `night` |
| Husk camel-husk jockey | none |
| Skeleton trap horsemen | `skeleton-trap` |

### Pathfinding (entities.md)

| Behaviour | Sessions |
|---|---|
| Walking paths to targets around obstacles | `zombie`, `villager-panic`, `golems`, `mob-targets` |
| Paths through doors, opening and closing | `doors` |
| Paths kept out of the sun | `skeleton-sun` |
| Wall climbing past where paths go | `spider` |
| Swimming and amphibious paths | `guardians`, `drowned`, `frogs`, `turtles` |
| Flying paths | `beehome`, `parrots`, `allays`, `happy-ghasts` |
| Lava paths (striders) | `striders` |
| Leaf cost for ravagers | `ravaged` |
| Village-guided paths, job site reach | `village-zombie`, `yield` |
| Random stroll target picks | `villagers`, `foxes`, `camels`, `polar-bears` |
| Danger costs (fire, berry bushes, powder snow) avoided | `fox-berries` (partly: berry bushes) |
| Paths stopping at the world border | `border-paths` |

### Mob effects (entities.md)

| Behaviour | Sessions |
|---|---|
| Effects ticking on players: regeneration, poison, wither, ending | `dosed`, `caves`, `withered` |
| Instant health and damage on living and undead | `splash`, `linger`, `arrow-thorns` |
| Levitation, slow falling, jump boost, dolphin's grace movement | `lifted`, `shulkerbullets`, `water-effects` |
| Absorption, health boost, totem effects | `undying`, `eaten`, `wither-skulls` |
| Effects from tipped arrows, potions, stew, milk clearing | `tipped`, `eaten`, `splash` |
| Beacon and conduit effects | `beacons`, `conduit` |
| Speed and slowness modifiers sent | `dosed`, `bane` |
| Hunger from husks, mining fatigue from elders | `husks`, `elders` |
| Darkness from wardens and shriekers | `wardens`, `sculk-shriek`, `warden-summon` |
| Invisibility, blindness | `wandering-trader`, `illusioners` |
| Nausea | `zoglins`, `potent-sulfur`, `sulfur-stand` |
| Glowing | `spectral-arrows`, `entity-commands` |
| Weaving, oozing, wind charged, infested on hurt or death | `death-bursts`, `blasts`, `webs`, `infested` |
| Bad omen turning to trial omen | `trial-pair` |
| Bad and trial omen given to a mob, their sound | `mob-omen`, `omen-convert` |
| Weakness and strength on attacks | `bogged`, `cure` |
| Water breathing, turtle helmet | `water-effects` (partly: breath of the nautilus) |
| Blindness preventing critical hits | none |
| Saturation effect | none |

### Attributes (entities.md)

| Behaviour | Sessions |
|---|---|
| `/attribute` get, base set, modifiers add and remove | `world-commands` |
| Max health set on mobs | `golem-thorns`, `spear-villager`, `wolf-defend` |
| Scale changing hitboxes | `shulker-scale`, `world-commands` |
| Movement speed from sprinting, effects, soul speed | `dosed`, `soul`, `soul-zombie` |
| Armor and toughness from equipment | `protect`, `zombie-sword` |
| Spawn reinforcements chance | `reinforcements`, `zombie-reinforce` |
| Horse jump strength and speed inheritance | `leaps`, `horse-breed` |
| Luck modifiers | `world-commands` |
| Burning time (fire protection shortening burns) | none |
| Waypoint transmit range on mobs | `mob-waypoints` |
| Gravity, step height, safe fall distance, movement efficiency set on mobs | none |
| Knockback and explosion knockback resistance | `ravagers` (partly: ravager's own) |

## Items, combat, loot, advancements and menus

### Items: entities placed or spawned from items (items.md)

| Behaviour | Sessions |
|---|---|
| Spawn egg used on a block spawns the mob on top (moved up out of the block) | `spawn-eggs`, `spawn-egg-kinds`, `spawn-egg-bosses`, `egg-boat` |
| Spawn egg used in the air at water spawns in the water; at a non-liquid does nothing | `spawn-eggs` |
| Spawn egg used on a spawner sets its next spawn | `spawn-eggs` |
| Spawn egg used on a trial spawner overrides its mob | `odd-spawns` |
| Spawn egg used on a mob of its own type makes a baby | `egg-babies-488` |
| Named spawn egg gives the mob its name; creative keeps the egg | `spawn-eggs` |
| Spawn egg carrying variant components (`wolf/variant` etc.) or `entity_data` | `egg-variants`, `variant-eggs`, `egg-load`, `egg-data` |
| Fish, axolotl and tadpole buckets let the mob out with its bucket data | `fish-buckets`, `spawn-egg-kinds` |
| Boat and chest boat placed on water / ground from the hand | `boats`, `poplar-boats`, `dolphin-boats` |
| Minecarts placed on rails from the hand | `minecarts`, `new-minecarts`, `chest-minecarts`, `hopper-cart-menu` |
| Armor stand placed from the hand | `block-tools` |
| Armor stand, item frame, painting or boat item with `entity_data` | `entity-data-items` (partly: armor stands, an item frame and a cushion) |
| Item frame, glow item frame and painting hung on a wall | `hanging`, `framed-maps` |
| End crystal placed on obsidian / bedrock | `crystals`, `fight-respawn`, `fight-abort` |
| Lead tied to a fence makes a knot | `knots`, `leads` |
| Firework rocket used on a block launches it | `rocket-launches`, `rocket-bursts` |
| Cushion placed and sat on | `cushions`, `cushion-blocks` |

### Items: used on blocks (items.md)

| Behaviour | Sessions |
|---|---|
| Axe strips logs, scrapes copper, removes wax | `block-tools`, `pillar-axis` |
| Shovel makes paths and puts out campfires | `block-tools`, `campfire-cook`, `path-placed` |
| Hoe tills dirt, rooted dirt (roots drop), coarse dirt | `block-tools` |
| Honeycomb waxes copper, statues and signs | `block-tools`, `copper-chests`, `signs` |
| Flint and steel / fire charge light candles, campfires, fire, TNT | `block-tools`, `sulfur-fuse`, `dispensers` |
| Bone meal grows crops and plants; water plants | `bone-meal`, `dispense-meal` |
| Bone meal's `ITEM_INTERACT_FINISH` vibration | none |
| Shears carve a pumpkin, trim vines, take honeycomb from a hive | `campfire-cook`, `block-tools`, `hive-shear` |
| Brush uncovers suspicious sand and gravel | `brushes` |
| Brush blocked by a pickable entity / collider vs outline | none |
| Ender eye fills a frame and opens the portal, pushing entities up | `eyes` |
| Player standing in the frame pushed up when the eye fills it | none |
| Compass used on a lodestone tracks it | `compass` |
| Map used on a banner marks it | `maps` |
| Debug stick cycles properties | `block-tools` |
| Buckets on cauldrons, bottles on cauldrons, banner and armor washed | `use_items` |
| Water bottle / splash water on dirt makes mud | `bottle-fill`, `dispensers` |
| Record into a jukebox, book onto a lectern or shelf | `use_books`, `allay-dupe`, `lectern-menu` |
| Glass bottle filled from a full hive | `placed-components` (partly: dispenser only) |
| Placed command block / structure block set up from the placer | `command-place`, `op-blocks` |
| Placed block items take their components (`block_entity_data`, `block_state`, name) | `placed-components`, `place_creative` |

### Items: used in the air or over time (items.md)

| Behaviour | Sessions |
|---|---|
| Snowball, egg and bottle o' enchanting thrown, hits and breaks | `snowballs`, `egg-throws`, `xp-bottles` |
| Ender pearl thrown, teleports and its fall damage | `select`, `mites` |
| Wind charge thrown by a player | `wind-deflect`, `blasts` |
| Splash and lingering potions thrown | `splash`, `linger`, `lingering-throw` |
| Bow drawn and released, infinity, multishot, breaking at end of durability | `bow-shots` |
| Crossbow charged, loaded, shot, quick charge, multishot, firework | `crossbow-shots`, `crossbow-rockets` |
| Trident thrown, loyalty returning, dropped if owner can't take it | `trident-throws`, `trident-loyalty`, `trident-drop` |
| Riptide spin in water | `riptide`, `riptide-hit` |
| Fishing rod cast, hook settles, bite and reel in | `rod-casts`, `rod-hooks`, `hook-border`, `fishing-luck` |
| Fishing rod `ITEM_INTERACT_START/FINISH` vibrations | none |
| Goat horn blown, cooldown, `INSTRUMENT_PLAY` game event | `horn-spyglass`, `use-vibrations` |
| Spyglass used and stopped | `horn-spyglass`, `adv-reach` |
| Firework rocket while gliding boosts | `glide-boost` |
| Firework boost drops held leads | none |
| Elytra gliding | `glide`, `glide-boost` |
| Armor swapped by use (`swapWithEquipmentSlot`), binding curse blocks it | `armor-swap` |
| Body / saddle slot equippable swapped by a player | none |
| Bundle used drops its contents over time | `bundle-uses` |
| Written book opened and resolved; knowledge book learned | `book-uses`, `recipe-book` |
| Empty map used makes a filled map | `maps`, `cartography`, `map-extending` |
| Lily pad and frogspawn placed on water | `water-placing` |
| Bucket filled and emptied, powder snow bucket | `bucket-use` |
| Glass bottle filled from water and dragon's breath | `bottle-fill` |
| Eye of ender thrown toward a stronghold | `eye-throws`, `eyes` |
| Shield raised | `shields`, `ravager-shield` |
| Spear readied and charged, jabbed | `spear-charge`, `spear-jab` |
| Ominous bottle drunk gives bad omen of its amplifier | none |
| Totem of undying pops when held at death | `undying` |

### Items: hooks run for mobs (items.md)

| Behaviour | Sessions |
|---|---|
| Animals fed their food, love mode and breeding | `feed`, `horse-breed`, `goat-breed`, `wolf-breed` |
| Babies fed grow faster | `feed`, `agelock`, `growth-particles` |
| Taming with an item (wolf bone, cat fish, parrot seeds) | `wolf-tame`, `cat-tame`, `parrot-tame`, `ocelot-trust` |
| Name tag on a mob | `naming`, `stand-use` |
| Saddle, harness, horse and wolf armor put on | `saddles`, `horse-gear`, `wolf-armor`, `happy-ghast-ride` |
| Shears on sheep, snow golem, bogged, mooshroom, copper golem | `shearing`, `snow-golem-shear`, `bogshear`, `copper-golem-shear` |
| Bucket on a cow / goat milks it | `shearing` (partly), `goats` |
| Golden apple on a weakened zombie villager starts its cure | `cure` |
| Iron ingot repairs an iron golem | `golem-repair` |
| Fox eats what it holds; its consume effects and remainder | `fox-eat`, `fox-eats` |
| Gold given to a piglin to barter | `barter`, `piglin-shiny` |
| Item given to an allay | `allay-dupe`, `allays` |
| Fed item's `use_remainder` (data-driven food) given back | none |
| Chest on a donkey / llama | `donkeychest`, `llama-chest` |

### Crafting and crafting hooks (items.md, first audit: done)

| Behaviour | Sessions |
|---|---|
| Shaped recipe in the inventory grid and table (pickaxe, honey block) | `crafts` |
| Shapeless recipe (planks from a log) | `crafts` |
| Crafting remainder left in the grid (honey bottle's glass bottle) | `crafts`, `crafter-craft` |
| Shift-click on result crafts as many as the grid makes | `crafts` |
| Firework rocket special recipe | `crafts` |
| Map extending special recipe and its post-processing | `map-extending` |
| Armor / leather dye (`DyeRecipe`) | none |
| Banner duplicate, book cloning, shield decoration | none |
| Firework star and star fade | none |
| Tipped arrows (`ImbueRecipe`) | none |
| Repair two damaged tools in the grid (`RepairItemRecipe`) | none |
| Decorated pot from sherds | `crafter-specials` |
| Music disc 5 from disc fragments | `crafter-specials` |
| Transmute (dyeing shulker box / bundle) | none |
| Smelting in a furnace, blast furnace, smoker; fuel burn time | `furnaces`, `furnace-menu`, `hoppers` |
| Campfire cooking | `campfire-cook` |
| Stonecutting recipes picked and cut | `stonecutter` |
| Smithing transform (netherite upgrade) keeps enchantments and damage | `smithing` |
| Smithing trims | `smithing` |
| Brewing recipes (awkward, effect potions, redstone) | `brewing`, `hoppers` |
| Crafter crafts when powered, drops result and remainder | `crafter-craft`, `crafter-into`, `crafter-hoppers` |
| Crafter crafting a map-extending recipe (post-process skipped) | none |

### Data components (items.md)

| Behaviour | Sessions |
|---|---|
| `food` / `consumable`: eat time, nutrition, saturation, can't eat when full | `eaten`, `sculk-eaten`, `use_items` |
| `consume_effects`: apply effects, remove effects (honey), clear all (milk) | `eaten` |
| `consume_effects`: `teleport_randomly` (chorus fruit) | `chorus` |
| `remove_effects` given a mob effect tag | none |
| `use_remainder` after eating (honey bottle, stew bowl) | `eaten`, `fox-eats` |
| `use_remainder` / `use_cooldown` on non-consumable uses, bows, tridents | none |
| `use_cooldown` on consumables and instruments (chorus, goat horn, pearl) | `chorus`, `horn-spyglass`, `select` |
| `death_protection` (totem) | `undying` |
| `villager_food` counted from the stack | `breed`, `pickup` (partly: built-in foods only) |
| `compostable` layers | `use_items`, `compost`, `composter-hoppers`, `book-compost` |
| `equippable` swap, dispenser equip, `damage_on_hurt` | `armor-swap`, `dispense-entities`, `wolf-armor`, `body-armor-wear` |
| `weapon` / `tool` wear and mining speed | `attack`, `dig`, `thorns-sword` |
| `blocks_attacks` (shield) | `shields`, `ravager-shield`, `zoglin-shield` |
| `kinetic_weapon` / `piercing_weapon` / `damage_type` (spear) | `spear-charge`, `spear-jab`, `spear-duel` |
| Inline sound events in weapon components | none |
| `can_break` / `can_place_on` in adventure mode | `adventure-checks`, `projectile-adventure`, `op-blocks` |
| `bucket_entity_data`, `salmon/size`, tropical fish pattern | `fish-buckets` |
| `block_entity_data`, `container`, `custom_name`, `block_state` placed | `placed-components` |
| `block_transformer` (inline or random state) | none |
| `note_block_sound` on a head over a note block | none |
| `written_book_content` resolved on open / lectern | `book-uses` (partly: no selector/score text) |
| `writable_book_content` edited and signed | `picks` |
| `instrument` (registry) | `horn-spyglass` |
| `lodestone_tracker` | `compass` |
| `map_id`, map decorations | `maps`, `framed-maps` |
| `bundle_contents` | `bundles`, `bundle-uses` |
| `charged_projectiles`, `fireworks`, `potion_contents` | `crossbow-shots`, `rocket-launches`, `splash` |
| `trim`, `repair_cost`, `enchantments`, `stored_enchantments` | `smithing`, `anvil`, `grindstone` |
| `intangible_projectile` (creative arrow) | `bow-shots` |
| `tooltip_style`, `creative_slot_lock`, `provides_pottery_pattern` | `item-functions`, `crafter-specials` |
| Component predicates (`execute if items`, `clear`) | `component-predicates`, `clear` |

### Dispensers (items.md)

| Behaviour | Sessions |
|---|---|
| Default drop and dropper into a container | `dispensers`, `crafter-into` |
| Dropper / crafter into a chest minecart or chest boat in front | `cart-droppers` |
| Arrows, snowballs, fire charge, wind charge shot | `dispensers`, `arrow-thorns` |
| Splash potion thrown, awkward potion | `dispensers` |
| Tipped / spectral arrows, eggs, bottles o' enchanting, lingering potions | none |
| Firework rockets launched | `dispense-rockets` |
| TNT primed | `dispensers` |
| Water, lava, powder snow buckets emptied and refilled | `dispensers` |
| Fish bucket emptied | `dispense-entities` |
| Glass bottle filled from water / honey | `dispensers`, `placed-components` |
| Water bottle turns dirt to mud | `dispensers` |
| Glowstone charges a respawn anchor | `dispensers` |
| Flint and steel lights fire, campfire, candle, TNT | `dispensers` |
| Bone meal grows plants and seagrass | `dispense-meal` |
| Carved pumpkin builds a snow golem; wither skull | `dispensers`, `dispense-shears-skulls` |
| Shulker box placed | `dispense-shears-skulls`, `placed-components` |
| Shulker box blocked by non-living entities | none |
| Honeycomb waxes copper | `dispensers` |
| Shears on sheep, snow golem, mooshroom, leashed mob, beehive | `dispense-entities`, `dispense-shears-skulls`, `sulfur-dispense` |
| Shears on a copper golem | none |
| Brush on an armadillo | `dispense-entities` |
| Armor and saddles equipped on mobs, stands and players | `dispense-entities` |
| Harness on happy ghast, saddle/armor on nautilus | `dispense-harness` |
| Chest put on a donkey | `dispense-entities` |
| Spawn eggs dispensed | `dispense-entities`, `dispense-eggs` |
| Spawn egg kept when nothing spawns (peaceful) | none |
| Boats and minecarts placed, armor stand placed | `dispense-vehicles` |
| Dispenser game events (vibrations) | none |

### Enchantments: effects and enchantments (items.md)

| Behaviour | Sessions |
|---|---|
| Sharpness, smite, bane of arthropods add damage | `enchant`, `bane`, `stand-hits` |
| Knockback | `enchant`, `zombie-sword`, `spear-magic` |
| Fire aspect ignites (player and mob weapons) | `enchant`, `duel-thorns`, `zombie-sword`, `spear-villager` |
| Bane slows arthropods (`apply_mob_effect`) | `bane` |
| Sweeping edge adds sweep damage | none |
| Looting: more drops, equipment drop chance | `looting` |
| Fortune on ores and crops | `fortune` |
| Silk touch | `pot-break`, `adv-reach`, `enderman-drop` |
| Efficiency | `box-break`, `piglin-guard` |
| Unbreaking chance to skip wear | `thorns-sword`, `glide` |
| Mending repairs from orbs | `orbs` |
| Protection, fire protection, feather falling | `protect`, `fall-armored`, `magma-fireproof` |
| Blast and projectile protection | none |
| Thorns from player, mob, villager armor | `thorns`, `zombie-thorns`, `arrow-thorns`, `villager-thorns` |
| Frost walker freezes water, immune to magma | `frost`, `frost-zombie`, `magma-frost` |
| Soul speed speeds and wears | `soul`, `soul-zombie` |
| Depth strider, respiration, aqua affinity | none |
| Swift sneak | none |
| Curse of binding, curse of vanishing | `armor-swap`, `death`, `cure-kept` |
| Power, punch, flame on bows | `skeleton-bow` (partly: mob only) |
| Infinity | `bow-shots` |
| Multishot, quick charge, piercing | `crossbow-shots`, `multishot`, `piercing`, `arbalistic` |
| Loyalty, riptide, channeling | `trident-loyalty`, `riptide`, `channeling` |
| Impaling | none |
| Lure | `rod-casts`, `fishing-luck` |
| Luck of the sea | `fishing-luck` |
| Density, breach, wind burst (mace) | `mace`, `mace-wind`, `smashes`, `mob-burst` |
| Lunge (`post_piercing_attack`) | `spear-lunge`, `mob-lunge`, `sword-lunge` |
| Data-pack enchantments with other effect types (`replace_block`, `run_function`, `summon_entity` non-lightning) | `enchant-effects`, `enchant-inline`, `enchant-inline-spawned`, `enchant-spawned-blocked` (partly: `replace_block` and `run_function`, not `summon_entity`) |

### Enchantments: providers (items.md)

| Behaviour | Sessions |
|---|---|
| Enchanting table offers and seed | `enchanting` |
| Villager trades with enchanted books and gear | `enchanted` |
| Loot tables' `enchant_randomly` / `enchant_with_levels` | `container-loot`, `vaults` (partly) |
| Mob spawn equipment enchanted by local difficulty | `spawner-gear` (partly) |
| Enderman's carried block drop (`enderman_loot_drop`) | `enderman-drop` |
| `/enchant` command | `world-commands` |

### Loot: conditions and predicates (items.md)

| Behaviour | Sessions |
|---|---|
| `match_tool` (shears, silk touch) in block drops | `dig`, `pot-break`, `box-break` |
| `survives_explosion`, `explosion_decay` | `blasts`, `tnt` |
| `killed_by_player`, `random_chance` in mob drops | `enchant`, `zombie`, `attack` |
| `entity_properties` on fire (cooked meat) | `enchant`, `burning` |
| `damage_source_properties` (e.g. turtle `#is_lightning`) | none |
| `random_chance_with_enchanted_bonus` (looting) | `looting` |
| `table_bonus` (leaves saplings, fortune) | `fortune` |
| `block_state_property` | `dig` (partly) |
| `entity_scores`, `value_check`, `time_check`, team | `loot-predicates` |
| `environment_attribute_check` | `compute-env` |
| `location_check` (fluids, structures) | `honey-smoke`, `structure-piece` |
| Entity predicates: tags, effects, NBT, passenger, vehicle, target, raider | `loot-entity-predicates`, `select` |
| Entity predicates in non-command rolls (mob deaths, block drops) | none |
| `inverted`, `any_of`, `all_of`, `reference` | `select` |
| Item predicates and component predicates | `component-predicates`, `clear` |
| Block predicates with `components` / `predicates` | `loot-copies` |

### Loot: providers, entries and functions (items.md)

| Behaviour | Sessions |
|---|---|
| Score and storage number providers | `loot-predicates` |
| `environment_attribute` provider | `compute-env` |
| Item, alternatives, inline tables via `/loot` | `world-commands` |
| `slots` entry, `slot_range` | `select`, `world-commands` |
| `dynamic` contents entry (shulker box drop) | `box-break` |
| Item modifiers (`set_name`, `set_lore`, `set_damage`, `set_components`, `copy_name`, `fill_player_head`, `set_contents`...) | `item-modifiers` |
| `exploration_map` | `explorer-maps`, `explorer-claimed` |
| `furnace_smelt` | `enchant`, `burning` |
| `copy_components` from block entity | `pot-break`, `box-break` |
| `set_name` / `set_lore` with entity-resolved text | `loot-copies` |
| `copy_components` from an entity source | `loot-copies` |
| `enchanted_count_increase` (looting) | `looting` |
| `apply_bonus` (fortune formulas) | `fortune` |

### Loot: where tables are rolled (items.md)

| Behaviour | Sessions |
|---|---|
| Block drops | `dig`, `spill`, `pot-break` |
| Mob deaths | `attack`, `enchant`, `zombie` |
| Chest / barrel opened with a loot table | `container-loot`, `loot-unpack` |
| Container broken with a loot table | `container-loot` |
| Chest minecart opened, broken, pulled by hopper | `cart-loot`, `cart-spill` |
| Hopper minecart that still has a loot table taking an item | `cart-stand-loot` |
| Decorated pot loot | `loot-unpack` |
| Structure placement loot seeds | `template-loot` |
| Fishing | `rod-casts`, `fishing-luck` |
| Piglin bartering | `barter` |
| Archaeology brushing | `brushes` |
| Shearing and brushing tables (`shearing/*`, `brush/armadillo`) | `shearing`, `bogshear`, `brush` |
| Vault rewards | `vaults` |
| Trial spawner rewards | `trial-spawners` |
| Mob equipment tables | `spawner-gear` |
| Cat morning gift, hero of the village gift | `cat-relax`, `hero-gifts` |
| Sniffer digging | `sniffers` |
| Copper golem opening a loot chest | `golem-loot` |
| Advancement reward tables | `rewards` |
| Charged creeper kills drop mob heads | `creeper-heads` |

### Advancements: criterion triggers (items.md)

| Behaviour | Sessions |
|---|---|
| `inventory_changed` (story/root, recipe unlocks on pickup) | `items`, `crafts`, `rewards` |
| `recipe_unlocked` | `recipe-book`, `book-uses` |
| `recipe_crafted`, `crafter_recipe_crafted` | `crafts`, `crafter-craft` |
| `player_killed_entity`, `entity_killed_player` | `enchant`, `arbalistic`, `zombie`, `thorns` |
| `kill_mob_near_sculk_catalyst` | `sculk-catalyst` |
| `killed_by_arrow` | `arbalistic` |
| `player_hurt_entity`, `entity_hurt_player` | `attack`, `zombie` |
| `target_hit` | `bullseye`, `thrown-blocks` |
| `shot_crossbow` | `crossbow-shots` |
| `spear_mobs` | none |
| `channeled_lightning`, `lightning_strike` | `channeling`, `lightning` |
| `enchanted_item` | `enchanting` |
| `brewed_potion` | `brewing` |
| `construct_beacon` | `beacons`, `beacon_menu` |
| `consume_item` | `eaten` |
| `effects_changed` | `dosed`, `eaten` |
| `used_totem` | `undying` |
| `levitation` | `shulkerbullets` (partly: under 50 blocks) |
| `filled_bucket` | `bucket-use` |
| `item_used_on_block`, `placed_block`, `default_block_use`, `any_block_use` | `place`, `block-tools`, `use` |
| `allay_drop_item_on_block` | none |
| `player_interacted_with_entity` | `naming`, `leads`, `saddles` |
| `player_interacted_with_entity` on item frames / interaction entities | none |
| `player_sheared_equipment` | `copper-golem-shear`, `saddles` |
| `bred_animals`, `tame_animal` | `feed`, `wolf-tame` |
| `cured_zombie_villager` | `cure` |
| `villager_trade` | `villager` |
| `fishing_rod_hooked` (rod, item) | `rod-casts`, `rod-hooks` |
| `fishing_rod_hooked` with an `entity` condition | none |
| `player_generates_container_loot` | `container-loot` |
| `thrown_item_picked_up_by_entity` (piglin takes gold) | `piglin-shiny` |
| `thrown_item_picked_up_by_player` (allay delivers) | none |
| `summoned_entity` | `golem-build`, `wither` |
| `used_ender_eye` | `eye-throws` |
| `using_item` (spyglass looking at), `location` with equipment, `started_riding`, `bee_nest_destroyed` | `adv-reach` |
| `slept_in_bed` | `select` |
| `voluntary_exile` | `raid-banner` |
| `hero_of_the_village` (raid won) | `raid-victory` |
| `changed_dimension` | `end`, `tp-dimension` |
| `nether_travel` (distance through the Nether) | none |
| `enter_block` (end gateway) | `gateways` |
| `item_durability_changed` | `thorns-sword`, `soul` |
| `slide_down_block` | `honey` |
| `fall_from_height`, `fall_after_explosion` | `fall`, `blasts` (partly) |
| `ride_entity_in_lava` | `strider-ride` |
| `avoid_vibration` | `sculk-blocks` |
| `tick` (data pack) | `rewards` |
| Criteria given as tags (`#recipes`, `#loot_tables`) | none |

### Advancements: rewards (items.md)

| Behaviour | Sessions |
|---|---|
| Experience reward | `rewards` |
| Loot reward: what fits added, the rest dropped | `rewards` |
| Function reward run as the player | `rewards` |
| Recipe rewards (recipe advancements) | `items`, `crafts` |
| Loot reward given as one ID string or a tag | none |
| `/advancement grant` / `revoke` | `world-commands` |

### Recipe book (items.md)

| Behaviour | Sessions |
|---|---|
| Recipe placed from the book in inventory grid, table and furnace | `recipe-book` |
| Ghost recipe when too little | `recipe-book` |
| Book tabs opened, filtered, closed | `picks` |
| `/recipe give` / `take` | `world-commands` |
| `limited_crafting` game rule blocks unknown recipes | `limited-crafting` |

### Menus: click types and packet handling (items.md)

| Behaviour | Sessions |
|---|---|
| PICKUP left / right, merge, wrong cursor corrected, stale state | `clicks` |
| QUICK_MOVE (shift-click) | `clicks`, `crafts`, `furnace-menu` |
| SWAP with hotbar key | `clicks`, `smithing`, `stonecutter` |
| SWAP with offhand (button 40) | none |
| CLONE (creative middle-click) | none |
| THROW from a slot | `items`, `stonecutter`, `cartography` |
| QUICK_CRAFT (drag) | `clicks`, `crafts` |
| PICKUP_ALL (double click) | `stonecutter` |
| Clicks outside the window drop the cursor | `items` |
| Creative set slot | `inventory` |
| Creative drop out of the inventory (slot -1) and its throttle | `creative-drops` |
| Dead or dying player's click is refused | none |
| Bundle select / take out via clicks | `bundles` |
| Container closed returns grid / inputs | `crafts`, `stonecutter`, `anvil` |

### Menus: opening and validity (items.md)

| Behaviour | Sessions |
|---|---|
| Chest, large chest, trapped chest, barrel, ender chest, shulker box open and close | `use_containers` |
| Blocked chest doesn't open | `use_containers` |
| Menu closed when the block is broken or replaced | `stonecutter`, `enchanting`, `anvil`, `crafter-menu`, `menu-destroy` |
| Interact statistics (`INTERACT_WITH_*`) | `stonecutter`, `loom`, `smithing` |
| Spectator opens a menu read-only | `lectern-menu` |
| Menu closed when the player walks out of range | none |
| `lock` component refuses to open and plays locked sound | `locked` |
| Entity menus: chest minecart, hopper minecart, chest boat | `chest-minecarts`, `hopper-cart-menu`, `boats` |

### Menus: each kind (first audit: done)

| Behaviour | Sessions |
|---|---|
| Inventory menu and its 2x2 grid | `clicks`, `crafts` |
| Crafting table | `crafts`, `recipe-book`, `map-extending` |
| Furnace menu: input, fuel, result, xp on take | `furnace-menu` |
| Blast furnace and smoker menus | none |
| Brewing stand menu | `brewing` |
| Enchanting table menu | `enchanting` |
| Anvil: repair, combine, book, rename, cost, wear | `anvil` |
| Grindstone: combine, disenchant, xp | `grindstone` |
| Smithing table | `smithing` |
| Stonecutter | `stonecutter` |
| Loom | `loom` |
| Cartography table: scale, lock, clone | `cartography` |
| Beacon menu: pay and choose effects | `beacon_menu` |
| Crafter menu: slot toggles, result shown | `crafter-menu` |
| Hopper menu | `use_containers`, `hopper-cart-menu` |
| Dispenser / dropper menu | `use_containers` |
| Shulker box menu refuses shulker boxes | `use_containers` |
| Horse / donkey inventory: saddle, armor, chest | `horseinv`, `donkeychest` |
| Llama inventory (carpet, chest) | none |
| Nautilus / happy ghast inventory | none |
| Lectern menu: page buttons, take book button | `lectern-menu`, `use_books` |
| Lectern menu book slot clicked | `lectern-take`, `lectern-clicks` |

### Menus: merchant (items.md)

| Behaviour | Sessions |
|---|---|
| Offers made on first open from trade sets | `villager`, `enchanted`, `dyed`, `wandering-trader`, `trade-levels`, `cartographer-maps` |
| Select trade moves payment in | `villager` |
| Take result trades, xp orb | `villager` |
| Shift-click trades till out of payment | `villager` |
| Hurting the villager reprices offers | `villager`, `villager-hero`, `trader-hurt` |
| Reprice yes/no sound after hurt | `villager-hero`, `trader-hurt` |
| Villager levels up after trades | none |
| Restock at job site | `work` |
| Gossip-driven price changes, hero discount | `villager`, `hero-discount`, `villager-hero` |
| Trading with a baby / no-profession villager refused | `villager` |

### Combat: damage types and sources (items.md)

| Behaviour | Sessions |
|---|---|
| Player attack, mob attack | `attack`, `zombie` |
| Arrow, trident, thrown (snowball/egg) | `arrows`, `channeling`, `snowballs` |
| Fall damage and its reductions | `fall`, `fall-armored`, `immune-falls`, `llama-fall` |
| Fire, lava, soul fire, campfire, burning | `burning`, `zombie-fire`, `stand-hits` |
| Hot floor (magma) | `magma`, `magma-frost` |
| Drowning, suffocation, starving, cramming | `drown`, `choke`, `buried`, `cram` |
| Magic and indirect magic (potions) | `splash`, `chorus`, `witch-throw` |
| Wither effect and wither skull | `wither-skulls` |
| Freezing | `freezing`, `powder` |
| Freezing ×5 for striders, blazes, magma cubes | `freeze-damage` (partly: blazes and striders) |
| Lightning | `lightning`, `channeling` |
| Explosion, fireworks | `blasts`, `tnt`, `rocket-bursts` |
| Fireball, wind charge, shulker bullet, llama spit | `ghast-reflect`, `wind-thorns`, `bullet-hit`, `llama-spit` |
| Sting, sweet berry bush, stalactite / falling block | `bee-sting`, `bushes`, `falling` |
| Helmet takes a quarter off falling-block damage for mobs | none |
| Mace smash, spear damage | `mace`, `spear-jab` |
| Dragon breath | `dragon-breath` |
| `/damage` with types and sources | `entity-damage`, `infested` |
| Item's own `damage_type` in player melee | `weapon-types` |
| Death messages name killer and item | `thorns`, `zombie`, `death` |
| Wither kill leaves a wither rose | `wither-roses` |
| Damage-type tags from a data pack (`is_lightning`, `mace_smash`) | none |

### Combat: attacks, weapons and blocking (items.md)

| Behaviour | Sessions |
|---|---|
| Attack strength / cooldown, second hit in a tick | `attack`, `duel` |
| Critical hit when falling | `fall`, `enchant` |
| Critical hit while blind or riding | none |
| Sweep attack | `sweep`, `duel`, `duel-sweep` |
| Sprint knockback attack ends sprint | `sweep`, `duel` |
| Hurt invulnerability window | `entity-damage`, `attack` |
| Knockback direction and strength | `sweep`, `zombie-fall` |
| Armor stands shaken and broken | `stand-hits`, `spear-stand` |
| Mace smash heavy / light, knockback area | `mace`, `smashes`, `zombie-mace` |
| Mob mace smash on another mob | `weapon-types` |
| Spear jab, charge, lunge, dismount, offhand, riding speed | `spear-jab`, `spear-charge`, `spear-dismount`, `spear-ride`, `spear-offhand` |
| Mob spear stabs | `zombie-spear`, `spear-villager`, `spear-unseat`, `mob-lunge`, `spear-kill` |
| Riptide spin hits a mob | `riptide-hit` |
| Riptide spin hits a player or armor stand, sweeps | none |
| Shield blocks melee, not from behind, not fire | `shields`, `shield-types` |
| Axe disables shield | `shields` |
| Shield blocks arrows and other projectiles | `shield-arrows` |
| Ravager / zoglin vs shield | `ravager-shield`, `zoglin-shield` |
| Mob crossbow with a firework rocket | `pillager-rockets` |
| Mob bows, crossbows, tridents | `skeleton`, `piercing`, `drowned-villager` |
| Player bow arrows hit and stick | `bow-shots`, `spectral-arrows`, `arbalistic` |
| Guardian thorns | `guardians` |
| Hurting wakes a sleeping mob | `sleep-hurt` (partly: player hurt only) |

### Combat: armor, toughness and protection (first audit: done)

| Behaviour | Sessions |
|---|---|
| Armor points reduce damage | `protect`, `slime`, `zombie-sword` |
| Armor toughness (diamond, netherite) | `zombie-sword` (partly: diamond only) |
| Armor wears when hurt | `slime`, `zombie-thorns`, `body-armor-wear` |
| Breach lowers armor effectiveness | `smashes` |
| Knockback resistance (netherite) | none |
| Wolf armor absorbs and wears | `wolf-armor` |
| Resistance effect | `ravager-shield`, `arrow-thorns` |
| Absorption hearts take damage first | `undying` |

### Combat: mob effects (items.md)

| Behaviour | Sessions |
|---|---|
| Poison, regeneration, instant health and harming | `splash`, `linger`, `dosed`, `eaten` |
| Wither effect | `wither-skulls` |
| Strength and weakness change melee damage | none |
| Slowness and speed modifiers | `bane`, `dosed`, `tipped` |
| Levitation, slow falling, jump boost, dolphin's grace | `lifted`, `water-effects` |
| Glowing from spectral arrows | `spectral-arrows` |
| Hunger effect drains food | none |
| Haste | `box-break`, `piglin-guard` |
| Wind charged, oozing, weaving, infested on death / hurt | `death-bursts`, `infested` |
| Omens carried over on conversion | `omen-convert` |
| Nausea from potent sulfur on armor stands | `sulfur-stand` |

### Food, hunger and exhaustion (first audit: done)

| Behaviour | Sessions |
|---|---|
| Eating restores food and saturation | `eaten`, `use_items` |
| Cake eaten by slices | `use_items` |
| Exhaustion from attacking, sprinting, jumping | `attack`, `swim`, `fall` |
| Starvation damage by difficulty | `choke` |
| Natural regeneration from food | `buried` |
| Peaceful refills food | `death_peaceful` |
| Always-edible foods (golden apple) when full | `eaten` |
| Poisonous foods (spider eye, pufferfish, rotten flesh) | none |
| Enchanted golden apple | none |

### Experience from items, enchanting and repair (first audit: done)

| Behaviour | Sessions |
|---|---|
| Orbs from kills, breeding and blocks | `attack`, `feed`, `orbs` |
| Bottle o' enchanting orbs | `xp-bottles` |
| Smelting xp on taking the result | `furnace-menu` |
| Smelting xp when a furnace is broken | `furnaces` |
| Grindstone xp | `grindstone` |
| Trade xp orbs | `villager` |
| Fishing xp | `rod-casts` |
| Mending repairs before the player gets xp | `orbs` |
| Enchanting costs levels and lapis | `enchanting` |
| Anvil cost, prior work penalty, too expensive | `anvil` |
| Xp dropped on death | `death` |
| `/xp` command | `enchanting`, `anvil` |

## Commands and data packs

### Execute (commands.md: Execute)

| Behaviour | Sessions |
|---|---|
| `execute as/at/positioned/positioned as/rotated/rotated as/facing/facing entity/anchored/align` change who and where a command runs | `select`, `selectors`, `entity-tp` |
| `execute in <dimension>`, and an unknown dimension failing | `select`, `tp-dimension`, `forceload`, `locate` |
| `execute positioned over <heightmap>` | `structure-piece`, `select` (partly: `world_surface` only) |
| `execute if/unless entity`, a condition with no `run` answering "Test passed" with a count | `select`, `selectors`, `entity-nbt`, `entity-predicate` |
| `execute if score` comparisons and `matches` ranges, unknown objective or holder failing | `select`, `score-compare` |
| `execute if block` with states, tags and NBT; `if blocks` all/masked and too large | `select` |
| `execute if data storage` | `select` |
| `execute if data block` / `if data entity` | none |
| `execute if items` / `if slots` on entity and block slots | `clear`, `block-items`, `component-predicates`, `loot-predicates` |
| `execute if dimension`, `if loaded`, `if biome` (ids, tags, unknown, unloaded) | `select`, `block-items` |
| `execute if/unless function` with return values, tags and macros | `select` |
| `execute if/unless predicate` (pack file, inline JSON, unknown, malformed) | `select`, `loot-predicates`, `loot-entity-predicates`, `honey-smoke` |
| `execute if stopwatch` | `world-commands` |
| `execute on owner/origin/attacker/target/passengers/vehicle/controller` | `world-commands`, `hurt-save` (partly: not `on leasher`) |
| `execute summon <entity> run ...` | `world-commands` |
| `execute store result/success score` (several targets, chained stores) | `select`, `bossbars` |
| `execute store ... storage <path> byte/short/int/long/float/double <scale>` | `select` |
| `execute store ... bossbar value/max` | `bossbars`, `select` |
| `execute store ... entity <path>` (player refused, mob data) | `select` |
| `execute store ... block <pos> <path>` | `store-block` |
| Fork limit from game rule `max_command_forks` | `command-limits` |
| `execute run` forking over many entities, each running in turn | `selectors`, `select`, `entity-commands` |

### Data and NBT paths (commands.md: forms that parse but don't run; forms that run only partly)

| Behaviour | Sessions |
|---|---|
| `data get storage/entity/block` with a path and scale, and missing paths failing | `select`, `world-commands`, `block-items` |
| `data merge storage` and `data modify ... set/merge/append/prepend/insert value` | `select` |
| `data modify ... set from storage/entity` | `select`, `world-commands` (partly: no `from block`) |
| `data modify ... set string` with start and end indexes | `select` |
| `data modify ... compute <source> <provider>` | `data-compute` |
| `data remove` of storage, entity and block paths | `select`, `entity-data`, `world-commands` |
| NBT paths: child keys, indexes, `[]` all elements, `[{...}]` filters, parents made on set | `select` (partly: no negative index, no root `{}` filter) |
| `data merge/modify entity` on mobs, stands, items, projectiles, TNT, clouds, fangs, knots, crystals, slime size | `entity-data`, `world-commands` |
| `data merge entity` on a player refused | `select` |
| `data merge entity` on mannequins and other kept-not-run entities | `mannequins` (partly: mannequins) |
| `data merge/modify block` on chests, signs, furnaces; bad data refused | `world-commands`, `command-blocks` |
| `data merge block` with a `lock`, test instance data, a creaking heart's creaking, bee SNBT, a vibration in flight | none |
| Command storage saved to `command_storage.dat` and read back | `select`, `roundtrip` |

### Items, loot, give and clear (commands.md)

| Behaviour | Sessions |
|---|---|
| `give` with components, over-stack counts dropped as items, invalid items and counts refused | `select`, `clear` |
| `clear` with item predicates, tags, counts, `0` to count, alternatives, malformed predicates | `clear` |
| `item replace entity` on player slots (hotbar, inventory, armor, offhand, enderchest, crafting) | `select`, `clear`, `world-commands` |
| `item replace entity` on mob armor, hands and saddle; a stack that doesn't fit refused | `entity-items` |
| `item replace/modify block` on chest, large chest, furnace and hopper slots | `block-items` |
| `item replace ... from entity/block` | `select`, `entity-items`, `block-items` |
| `item modify` with pack modifiers and inline ones | `select`, `item-modifiers`, `entity-items` |
| Slot sources: `slot_range`, `limit_slots`, `filtered`, `group`, `contents` of containers, bundles and crossbows | `select`, `world-commands` |
| Slot source `contents` nested in another `contents` | none |
| `item` on villager, piglin, pillager, horse/llama inventory, item entity, item frame and arrow slots | `mob-slots`, `item-entity-slots` |
| `loot give/spawn/insert/replace` from a loot table or inline table | `world-commands`, `explorer-maps`, `loot-predicates` |
| `loot ... kill <entity>` | `world-commands`, `loot-entity-predicates` |
| `loot ... mine <pos>` with a tool or a hand | `world-commands` |
| `loot ... fish <table> <pos>` | `world-commands` |
| `enchant` (levels, incompatible, unenchantable, mobs) | `world-commands` |
| `recipe give/take`, one or all | `world-commands`, `loot-predicates` |
| `xp set ... levels` | `enchanting`, `anvil`, `loot-predicates` |
| `xp add`/`xp query`, points and levels | none |

### Scoreboard, teams, tags and triggers (commands.md)

| Behaviour | Sessions |
|---|---|
| `scoreboard objectives add/remove/list` with dummy, health, custom stat and trigger criteria | `select` |
| `scoreboard objectives modify` displayname, rendertype, displayautoupdate, numberformat | `select` |
| `scoreboard objectives setdisplay` sidebar and list, shown to clients | `select`, `command-blocks` (partly: no `below_name` or team sidebars) |
| `scoreboard players set/add/remove/get/list/reset`, fake holders, selectors | `select`, `entity-commands` |
| `scoreboard players operation` | `select` (partly: `+=`, `/=` by a missing score, `><`, `%=`) |
| `scoreboard players display name/numberformat` | `select` |
| `scoreboard players enable` and `trigger`, re-use refused | `talk`, `select` |
| `trigger <objective> add/set` | none |
| Kill, death and team-kill criteria counted by the game | `rivals`, `teammates` |
| Scoreboard read from `scoreboard.dat` at start and saved | `scores`, `talk`, `rivals` |
| `team add/remove/empty/join/leave/list` | `world-commands`, `loot-predicates`, `loot-entity-predicates` |
| `team modify` colour, prefix/suffix, display name, friendly fire, nametags, death messages, collision | `world-commands`, `teammates`, `rivals` |
| `teammsg` | `talk` |
| `tag add/remove/list` | `entity-tags`, `world-commands` |

### Blocks and world editing (commands.md)

| Behaviour | Sessions |
|---|---|
| `setblock` replace/keep/destroy/strict, invalid states, above the world, unloaded | `select` |
| `setblock` with block entity NBT | `command-blocks`, `structure-blocks`, `world-commands` |
| `fill` hollow/outline/keep/destroy/replace with filter, too large | `select`, `structure-blocks`, `illusioners` |
| `clone` replace/masked/filtered with normal/force/move, overlap refused, too large, unloaded, `from <dimension>` | `world-commands` |
| `clone ... to <dimension>` across dimensions | none |
| `fillbiome` with replace filters, too large, unloaded | `world-commands` |
| `place feature/template/jigsaw/structure`, with rotation, mirror, integrity, unknown ids and unloaded targets | `place-commands`, `world-commands`, `template-loot`, `place-edge` |
| `forceload add/remove/query`, `remove all`, too many, in another dimension | `forceload`, `fight`, `tp-dimension` |
| `locate structure/biome/poi` | `locate`, `locate-saved`, `dolphin-treasure` |
| `setworldspawn` and `spawnpoint` (angles, out of world, unknown player) | `world-commands`, `select` |

### Entities: summon, kill, teleport and the rest (commands.md)

| Behaviour | Sessions |
|---|---|
| `summon` with NBT, passengers, fixed UUIDs, duplicate UUIDs, player, out of world | `select`, `entity-tp`, `selectors` |
| `summon` of giants, illusioners and poplar boats | `giants`, `illusioners`, `poplar-boats` |
| `summon` of a mannequin | `mannequins` |
| `kill` of players, mobs, items, selectors with none matched | `select`, `selectors`, `entity-commands` |
| `kill` of an ender dragon | `dragon-command-kill`, `dragon-kill-command` |
| `tp`/`teleport` to positions, entities, local and relative coordinates, `facing`, out of world | `select`, `entity-tp`, `entity-commands` |
| `tp` of an entity carrying passengers in its dimension | `entity-tp` |
| `tp` across dimensions of players, mobs and items | `tp-dimension` |
| `tp` of a mob with passengers into another dimension, or of an entity a player rides | `tp-riders` |
| `rotate` to angles, relative, facing a point or an entity | `world-commands` |
| `ride mount/dismount`, refused cases | `world-commands`, `markers`, `arrow-riders`, `leaps` |
| `effect give/clear` with durations, `infinite`, amplifiers, hidden particles | `entity-commands`, `loot-predicates`, many fight sessions (`blazes`, `piglins`) |
| `attribute get/base set/reset/modifier add/remove/value get`, on players and mobs, scale changing size | `world-commands` |
| `damage` with types, `at`, `by`, `from`, on mobs and the player | `entity-damage`, `world-commands`, `giants`, `illusioners` |
| `damage` of an armor stand or a non-living entity | `damage-things`, `damage-unliving` |
| `spreadplayers` | `world-commands` (partly: one player, no teams, `under`) |
| `spectate` an entity and stop | `world-commands` |
| `gamemode` and `defaultgamemode` | `select`, `world-commands` |

### Functions, macros, schedule and return (commands.md)

| Behaviour | Sessions |
|---|---|
| `function` by id and by tag, unknown ids and tags refused, a broken tag | `select` |
| Functions with lines that fail to parse are left out at load | `select` |
| Return values: `return <n>`, `return fail`, `return run`, stored by `execute store` | `select` |
| Recursion and a function calling itself till the command limit | `select` |
| Command limit from game rule `max_command_sequence_length` | `command-limits` |
| Macros from inline compounds, `with storage`, a storage path; numbers, strings, lists and compounds formatted | `select` |
| Macros `with block` / `with entity` | none |
| `#minecraft:load` on start and reload, `#minecraft:tick` each tick | `select` |
| `schedule function/tag` with append/replace, `clear`, zero delay refused | `select` |
| Scheduled functions saved to `scheduled_events.dat` | `select` |
| `debug function` trace | `select` |
| `function-permission-level` server property | `function-permission` |

### World state commands (commands.md)

| Behaviour | Sessions |
|---|---|
| `time set/add/query/pause/resume/rate`, `time of <dimension>`, clocks and timelines | `select` |
| `weather clear/rain/thunder` with durations | `select`, `talk`, `channeling` |
| `gamerule` query and set, rules sent to players as they change | `gamerules` |
| `difficulty` query and set | `world-commands` |
| `worldborder set/add/center/damage/warning/get`, growing over time | `world-commands` |
| `bossbar add/remove/list/get/set` and saved boss bars | `bossbars`, `bossbar-styles` |
| `tick rate/step/freeze/unfreeze/sprint stop` | `world-commands` |
| `tick query` and `tick sprint <time>` | none |
| `random value/roll` | `talk`, `select`, `bossbars` |
| `random value/roll` with a named sequence; `random reset` | `random-sequences`, `random-reset` |
| `stopwatch create/restart/query/remove` | `world-commands` |
| `seed` | `world-commands` |

### Chat, text and display commands (commands.md)

| Behaviour | Sessions |
|---|---|
| `say`, `me`, `msg`/`tell`, `teammsg`, `list`, `list uuids`, `help` | `talk`, `select` |
| `tellraw` with score, selector, NBT (block, entity, storage, interpret), translate, hover and separator parts | `select`, `block-items`, `entity-commands` |
| `title` title/subtitle/actionbar/times/clear/reset | `select` |
| `playsound` with sources, volume, min volume, far away; `stopsound` | `world-commands` |
| `particle` with options, `force`, viewers | `world-commands` |
| `dialog show/clear` | `world-commands` |
| `posteffect add/remove/list/clear` | `world-commands` |
| `waypoint list/modify` colour and style | `world-commands`, `mob-waypoints` |
| `swing` of players and mobs | `world-commands` |

### Server administration commands (commands.md)

| Behaviour | Sessions |
|---|---|
| `op`/`deop` of known and unknown players | `world-commands` |
| `ban`/`pardon`/`ban-ip`/`pardon-ip`/`banlist` | `world-commands` |
| `whitelist add/remove/list/on/off/reload` | `world-commands` |
| `kick` and `transfer` of an online player | `world-commands` (partly: only with no one matched) |
| `save-all`/`save-on`/`save-off` | `world-commands` |
| `setidletimeout`, and an idle player kicked | `world-commands` (partly: no kick) |
| `debug start/stop` | `world-commands` |
| `perf start/stop` and its report | `world-commands` (partly: `stop` with none running) |
| `jfr start/stop` | `world-commands` (partly: `stop` only) |
| `fetchprofile` | `world-commands` |
| `test create/locate/run/runmultiple/runclosest/runfailed/clear*/stop`, test blocks and instances | `place-commands` |
| `version` | none |
| `stop` typed by an op | none |

### Command blocks (commands.md)

| Behaviour | Sessions |
|---|---|
| Impulse block run by redstone, chain and conditional chain, repeating with `auto` | `command-blocks` |
| Command block output told to operators, `TrackOutput`, `SuccessCount` and `LastOutput` saved | `command-blocks`, `command-edit` |
| Editing a command block and a command block minecart from their screens; refused in survival | `command-edit` |
| Command block minecarts on activator rails | `command-carts` |
| Command block pulsed by an observer clock | `receivers` |
| Command block refused to a creative non-op breaking it | `dig_creative` |
| `command_block_output` game rule off | none |

### Selectors (commands.md)

| Behaviour | Sessions |
|---|---|
| `@a @p @r @s @e @n` | `select`, `selectors` |
| `name`, `team`, `gamemode`, `tag`, `type` (with `!` and tags) | `select`, `selectors` |
| `distance`, `x/y/z/dx/dy/dz`, `x_rotation`, `y_rotation` | `select` |
| `sort` and `limit` | `select`, `selectors` |
| `level`, `scores`, `advancements` | `select` |
| `nbt=` | `entity-nbt` |
| `predicate=` | `entity-predicate` |
| Selectors resolved in text components and score holders | `select`, `entity-commands` |
| Malformed selectors and options refused with their position | `select` |

### Parsing, suggestions, permissions and feedback (commands.md)

| Behaviour | Sessions |
|---|---|
| Command tree sent to a player, filtered by its permission | `compressed`, `talk`, `select` |
| Parse errors with their marker and context | `select`, `talk`, `clear`, `world-commands` |
| Server-side tab completion (players, objectives, teams, storages, functions, tags, boss bars, stopwatches, packs, attribute modifiers, criteria, item components, block states, templates) | `select`, `talk`, `world-commands`, `bossbars` |
| Tab completion for `test` resource selectors | `test-suggestions` |
| Commands a non-op may not use refused as unknown | `talk` |
| Ops from `ops.json` at level 4; spawn protection for non-ops | `select`, `dig` |
| `op-permission-level` server property | none |
| Command feedback to the source (success and failure texts) | `select`, `world-commands`, `talk` |
| Admin commands broadcast to other online ops (`log_admin_commands`) | none |
| `send_command_feedback` game rule off | `rule-screen` |
| Game rules screen's query answered with `ClientboundGameRuleValuesPacket` | `rule-screen`, `rule-values` |

### Predicates and number providers through commands (commands.md: Loot conditions; Entity predicates; Item, block and location predicates; Number providers)

| Behaviour | Sessions |
|---|---|
| `random_chance`, `inverted`, file predicates | `select`, `entity-predicate` |
| `entity_scores` | `loot-predicates` |
| `value_check` int/float with number providers | `loot-predicates` |
| `time_check` on a clock | `loot-predicates` |
| `environment_attribute_check` and `compute` of environment attributes | `compute-env` |
| `entity_properties`: type, team, effects, slots, player level/recipes/advancements/input | `loot-predicates`, `entity-predicate` |
| `entity_properties`: entity tags, `nbt`, passenger, vehicle, targeted entity, flags, raider | `loot-entity-predicates` |
| `location_check`: dimension, structures, smokey, fluid | `select`, `structure-piece`, `honey-smoke` |
| `location_check`: biome, block, light, position, can see sky | `loot-copies` (partly: a block by its components) |
| `match_block` with block entity NBT via `compute block` | `compute-env` |
| `weather_check`, `all_of`/`any_of`, `reference` conditions | `item-functions` (partly: `weather_check`) |
| Item predicates and component predicates in `execute if items` and `clear` | `component-predicates`, `clear`, `loot-predicates` |
| `compute` with constant, add, mul, div, pow, storage, score, conditional providers | `select`, `compute-env` |
| Number providers `binomial`, `enchantment_level`, `sum` and the rest | none |

### Item modifiers through `/item modify` (commands.md: Loot entries and item modifiers)

| Behaviour | Sessions |
|---|---|
| `set_count`, `set_name`, `set_lore`, `set_damage`, `set_custom_data`, `set_components`, `set_enchantments`, `toggle_tooltips`, `set_item` | `item-modifiers`, `select`, `item-functions` |
| Ominous bottle, loot table, book cover/pages, banner, custom model data, instrument, firework modifiers | `item-modifiers`, `item-functions` |
| `copy_name`, `copy_custom_data` from the entity and from storage, `fill_player_head` | `item-modifiers`, `loot-predicates` |
| `set_attributes` with drawn amounts | `item-modifiers` |
| `set_contents`, `modify_contents` | `item-modifiers` |
| `exploration_map`, `filtered` | `explorer-maps`, `explorer-claimed` |
| `enchant_randomly`, `enchant_with_levels`, `set_potion`, `set_stew_effect`, `limit_count`, `copy_components`, `copy_state`, `reference`, `sequence` by `/item modify` | none |

### Data packs, `/reload`, `/datapack`, registries (commands.md)

| Behaviour | Sessions |
|---|---|
| Packs in the world's `datapacks` folder found and enabled at start | `select`, `rewards`, `place-commands` |
| `/reload` reloads functions, predicates and modifiers, running `#load` again | `select` |
| `/datapack list/enable/disable` with `first`/`last`/`before`/`after`, unknown packs | `select` |
| Feature packs enabled (`trade_rebalance` by command, `minecart_improvements` in level.dat) | `select`, `new-minecarts` |
| `/datapack create` writes a new pack | `select` |
| Pack filters, overlays and format ranges | none (`probe:packs` checks them alone) |
| Pack functions, function tags, predicates, item modifiers and slot sources | `select` |
| Pack advancements with experience, loot and function rewards | `rewards` |
| Pack loot tables | `rewards` |
| Pack test instances, test environments and timelines | `place-commands` |
| Pack structure templates saved by structure blocks and placed | `structure-blocks`, `place-commands` |
| Pack worldgen (biomes, noise, density functions, features, structures) | `terragen` |
| Pack recipes | none |
| Pack block, item and entity type tags | `sculk-pack` (partly: a block tag) |
| Pack enchantments and damage types | `pack-enchantments`, `enchant-effects` |
| Pack dimensions and dimension types | `pack-dimension` |
| Pack registries synced to clients (variants, chat types, trims, banner patterns) | none (`probe:registries`, `probe:packs` check them alone) |
| Registries and known packs sent in configuration | `compressed`, `uncompressed` |

## World generation and storage

### Features (worldgen.md: Features)

| Behaviour | Sessions |
|---|---|
| Overworld chunks decorated in the server (ores, trees, flowers, lakes, springs, glow lichen, ice) as they finish generating | `ticking`, `terragen` |
| What neighbouring chunks' features leave each other, by decoration order | `ticking` (counted, not gated), `terragen` (counted) |
| Nether decoration (fungus forests, basalt, glowstone, fires, ores) around a player who arrives | `fortress-spawns`, `tp-dimension`, `select` |
| End main island: obsidian spikes with crystals and cages, the platform, the exit portal | `end`, `fight`, `fight-respawn`, `fight-kill` |
| End gateway exits: an island and a gateway made where none stands | `gateways` |
| End gateway exit search through chunks that aren't full yet | none |
| `place feature` of trees, flowers, ores and inline features; unknown and unloaded refused | `place-commands`, `world-commands` |
| Trees grown from saplings by bone meal (oak, birch, a 2x2 spruce) | `bone-meal`, `growth` |
| Bone meal's vegetation features: grass and flowers on grass, nylium vegetation, seagrass, sea pickles | `bone-meal` |
| Huge mushrooms, huge fungi, azalea trees and moss patches grown by bone meal | `trees` (partly: huge fungi and azalea) |
| Each configured feature placed alone under every placement modifier and block predicate | none (`probe:features` checks it alone) |
| `fill_layer` (custom flat layers that don't block motion) | none |
| `replace_single_block` from a pack or `place feature` | none |
| Fire on an End spike that clings to burnable neighbours | none |

### Structures (worldgen.md: Structures)

| Behaviour | Sessions |
|---|---|
| Villages: plains town centre and houses by jigsaw, with their villagers | `place-commands`, `world-commands`, `template-loot` |
| Villages of other biomes generated in the world (taiga pieces' bounds; starts compared) | `structure-piece`, `terragen` (partly: starts and references, blocks counted) |
| Strongholds' pieces, portal room and library | none (`probe:structures` checks starts alone) |
| Mineshafts (placed by command; starts in the world) | `place-commands`, `world-commands`, `explorer-claimed`, `terragen` (partly) |
| Ocean monuments, with their elder guardians | none (`probe:structures`) |
| Woodland mansions | none (`probe:structures`) |
| Nether fortresses generated about a player, their blazes' and wither skeletons' spawning | `fortress-spawns` |
| Bastion remnants | `bastion-placed` |
| End cities and their ships (elytra frame, shulkers) | none (`probe:structures`) |
| Ancient cities | none (`probe:structures`) |
| Trial chambers (pools, aliases, spawners, vaults) | `trial-placed` |
| Ruined portals, Overworld and Nether | none (`probe:structures`) |
| Shipwrecks and ocean ruins | none (`probe:structures`) |
| Desert pyramids and jungle temples (traps, hidden chests) | none (`probe:structures`) |
| Swamp huts | `place-commands`, `world-commands` |
| Igloos and their basements | `place-commands`, `world-commands`, `structure-blocks` (top only) |
| Buried treasure | none (`probe:structures`) |
| Pillager outposts | none (`probe:structures`) |
| Trail ruins | none (`probe:structures`) |
| Templates with integrity, rotation and mirror; chest loot seeded per placement | `template-loot`, `place-commands`, `structure-blocks` |
| Structure blocks save, load, corner-detect and refuse, through screens and redstone | `structure-blocks`, `place-commands` |
| Chests in generated structures keeping their loot table and seed | `terragen`, `template-loot` |
| Jigsaw block's Generate button | none |
| Jigsaw pools, fallbacks, feature elements and processors written inline in a pack | none |
| Templates saved by older versions upgraded as they load | none (`probe:datafix` checks it alone) |
| Template block entities with a lock, test data, a creaking, bee SNBT or a vibration | none |
| Block states with NBT in jigsaw `final_state` | none |

### Density functions, noise, aquifers, carvers and surface (worldgen.md: Density functions and noise router)

| Behaviour | Sessions |
|---|---|
| Overworld terrain shape from the noise router, in chunks the server generates | `ticking`, `terragen`, `structure-piece` |
| Aquifers: water and lava pockets, their post-processing as chunks start ticking | `ticking`, `terragen` |
| Ore veins (large copper and iron) | `terragen` (counted, not gated) |
| Cave and canyon carvers | `terragen`, `ticking` |
| Surface rules (badlands bands, peaks, frozen oceans, shores) | `terragen`, `ticking` |
| Nether terrain, lava sea and surface | `fortress-spawns`, `tp-dimension`, `select` |
| End islands and the void around them | `end`, `fight`, `gateways` |
| Noise and density functions replaced by a pack (Terralith, Terratonic) | `terragen` |
| Amplified, large biomes, caves and floating islands noise settings | none (`probe:terrain`, `probe:density` check them alone) |
| Old chunks blended into new terrain (`blend_alpha`, `blend_offset`, `blend_density`, biome blending) | none |
| A pack's own noise settings ID named by a dimension stem | `pack-dimension` |

### Biomes and their placement (worldgen.md: Density functions and noise router; first audit: done)

| Behaviour | Sessions |
|---|---|
| Overworld multi-noise biomes near and far (`locate biome`) | `locate` |
| Biome colours of explorer maps' previews | `explorer-maps` |
| Biomes of generated chunks as saved | `terragen` |
| Nether multi-noise biomes and their spawns | `locate`, `fortress-spawns` |
| End biome source (centre, highlands, midlands, islands, barrens) | `gateways`, `end` (partly: near the centre) |
| Flat world's plains biome, `execute if biome`, biome tags | `block-items` |
| `fillbiome` biomes sent to clients | `world-commands` |
| Biomes from a pack | `terragen` |
| Fixed, checkerboard and large-biomes sources | none (`probe:biomes` checks them alone) |

### Dimension generators and presets (worldgen.md: Dimension generators and presets)

| Behaviour | Sessions |
|---|---|
| A new flat world (classic layers, plains), made by each server | `compressed`, `uncompressed`, `inventory`, `rewards` |
| Flat chunks made around a loaded fixture | `redstone`, `dig`, `items` |
| Noise Nether and End beside a flat Overworld | `select`, `end`, `tp-dimension` |
| A saved noise world (seed `calcite`) loaded | `saved`, `terrain`, `locate`, `eye-throws` |
| Flat presets other than classic (`tunnelers_dream`, `water_world`, `snowy_kingdom`, `the_void`...) loaded from `world_gen_settings.dat` | `flat-preset` (partly: `desert`) |
| Flat worlds with structures (villages, strongholds) | `flat-structures`, `flat-preset` |
| Flat worlds with `features`/`lakes` | `flat-features`, `flat-preset` |
| `generator-settings` JSON for a new flat world | `flat-layers`, `flat-structures` |
| Flat Nether and End (`flat_all_dimensions`) | none |
| Debug world (`debug_all_block_states`) | `preset-debug` |
| Single biome world (`single_biome_surface`) | `preset-single-biome` |
| New amplified and large-biomes worlds from `level-type`, legacy names like `largebiomes` | none |
| A new noise world: its spawn found and spawn chunks made | none |
| Dimensions a pack adds | `pack-dimension` |

### Generation pipeline (worldgen.md: Generation pipeline)

| Behaviour | Sessions |
|---|---|
| Chunk statuses in order with their neighbours, from structure starts to full | `terragen`, `ticking`, `fortress-spawns` |
| Part-way chunks saved, then carried on from where they were | `ticking`, `terragen` (`--part-way`) |
| Post-processing as a chunk starts to tick (fluid ticks, blocks remade) | `ticking` |
| Mobs spawned as chunks generate | `terragen` (partly: types Calcite makes) |
| Structure mobs of types Calcite can't make yet (chest minecarts, villagers' kin, shulkers) | none |
| Chunks generated by forceload, teleport and travel, sent and ticking | `fortress-spawns`, `tp-dimension`, `fight`, `structure-piece` |
| Spawn chunks and spawn place of a new flat world | `compressed` |
| Player spawn place found on saved noise terrain | `saved` |

### Structure placement and `/locate` (worldgen.md: Structures; first audit: done)

| Behaviour | Sessions |
|---|---|
| Random-spread placement with salts and frequency (villages, mansions, ancient cities, trial chambers) | `locate`, `explorer-maps` |
| Concentric rings (strongholds) | `locate`, `eye-throws` |
| Legacy frequency reducers (mineshafts, buried treasure, shipwrecks, ocean ruins) | `locate`, `dolphin-treasure`, `explorer-maps` |
| Exclusion zones (pillager outposts away from villages) | none (`probe:structures`) |
| `locate structure` search order and radius; unknown ids and tags | `locate` |
| `locate biome` search | `locate` |
| `locate poi` near, far and from a saved poi chunk | `locate`, `locate-saved` |
| Exploration maps finding and skipping claimed structures | `explorer-maps`, `explorer-claimed` |
| Eyes of ender flying to the nearest stronghold | `eye-throws` |
| Dolphins leading to treasure | `dolphin-treasure` |
| Location predicates on structure pieces | `structure-piece` |
| A world without structures (eyes of ender used with no target) | `eyes` |
| `dimension_origin` placement | none |

### Chunk storage and region files (worldgen.md: Chunk storage and upgrading old worlds)

| Behaviour | Sessions |
|---|---|
| Saved chunks read from region files, lit and sent | `saved`, `terrain`, `ticking` |
| Chunks saved as vanilla saves them (blocks, block entities, waiting ticks, heightmaps, light) | `dig`, `place`, `use_containers`, `roundtrip` |
| End chunks saved after the dragon fight | `fight`, `fight-kill`, `fight-respawn` |
| Entity chunks read and saved | `items_saved`, `dig_drops`, `roundtrip` |
| POI chunks read and saved | `locate-saved`, `roundtrip` |
| Structure starts and references saved and read back | `explorer-claimed`, `roundtrip`, `terragen` |
| Ticks waiting in the save running on load | `terrain`, `redstone`, `comparators`, `water_blocks` |
| Every chunk, entity and POI region of a vanilla world resaved and read back by vanilla | `roundtrip` |
| Autosave by game time; `save-all`, `save-off` | `dig`, `world-commands` |
| Region file compressions (deflate, lz4, none), oversized `.mcc` chunks, broken headers | none (`probe:region` checks it alone) |
| Malformed chunk NBT (bad palettes, missing fields) | none (`probe:chunk_nbt` checks it alone) |

### Level, player and saved data (worldgen.md: Chunk storage and upgrading old worlds)

| Behaviour | Sessions |
|---|---|
| `level.dat` read and written (spawn, time, game type, data packs, generator) | `roundtrip`, `saved` |
| Hardcore and difficulty settings kept in `level.dat` | `hardcore` |
| A broken `level.dat` replaced by `level.dat_old`; `session.lock` | none (`probe:world_folder`, `probe:level_data` check it alone) |
| Player data read on join and saved (inventory, position, effects, respawn, pearls, vehicle) | `inventory`, `clicks`, `select`, `ride-save` |
| Advancements and statistics read and saved | `nightmares`, `rewards`, `select` |
| Scoreboard, command storage, scheduled functions, boss bars saved | `scores`, `select`, `bossbars` |
| Maps saved and read | `maps`, `cartography`, `explorer-maps` |
| Dragon fight and raids saved | `end`, `fight-bar`, `raid` |
| Forced chunks, random sequences, world border and weather saved | `roundtrip` |
| Game rules read from `game_rules.dat` | `terrain`, `redstone` |

### Upgrading old worlds (worldgen.md: Chunk storage and upgrading old worlds)

| Behaviour | Sessions |
|---|---|
| Chunks, entity chunks and POI chunks older than 26.3 upgraded as they load | none |
| `level.dat`, player data, advancements, stats and saved data from older versions upgraded | none |
| `--forceUpgrade`, `--eraseCache`, `--recreateRegionFiles` | none |
| Pre-1.18 chunks generated down to the new bottom (below-zero retrogen) | none |
| Pre-1.13 neighbour fix-ups (`UpgradeData`) | none |
| Legacy structure data of pre-1.13 worlds | none |

## Blocks and block entities

### Redstone (blocks.md)

| Behaviour | Sessions |
|---|---|
| Dust carries power, losing one a block, into lamps and repeaters | `redstone`, `comparators`, `tickers`, `sources` |
| Dust dot toggled to a cross by use; dust joins its neighbours as placed | `use`, `place_creative` (partly: flat joins, no step up or down a block) |
| Redstone torch powers the block it's on, burns out when toggled fast, relights 160 ticks on | `redstone` |
| Repeater delays a signal; delay changed by use | `redstone`, `pistons`, `use`, `comparator-place` |
| Repeater locked by a powered repeater at its side | none |
| Comparator reads containers and other analog outputs (cake, composter, cauldrons, frames, anchors, bulbs, hives, command blocks, shelves) | `comparators`, `hoppers`, `furnaces`, `bookshelf-hoppers` |
| Comparator compare and subtract modes with side inputs; mode toggled by use | `comparators`, `use` |
| Comparator or repeater placed with a signal into it already | `comparator-place` |
| Observer pulses on a change in front; two observers as a clock | `redstone`, `receivers`, `sources`, `pistons` |
| Piston and sticky piston push and pull, slime and honey drag, obsidian won't move, 12-block limit | `pistons`, `piston-pushes`, `glazed-pistons` |
| Pistons push, bounce and carry entities | `piston-pushes` |
| Piston powered by quasi-connectivity (a block above powered), budded by a later update | none |
| Dispenser and dropper fire on a rising edge only | `receivers`, `dispensers`, `dispense-rockets`, `crafter-craft` |
| Daylight detector follows sky light; inverted toggled by use | `tickers`, `use` |
| Target block signal by how near the middle an arrow or trident hits | `arrow-targets`, `bullseye`, `sources` (partly: arrows only) |
| Target block hit by a snowball, egg, potion, wind charge or other non-arrow projectile | none |
| Lightning rod powered by a strike, released after its ticks | `lightning`, `channeling`, `sources` |
| Sculk sensor's redstone output: powers neighbours, comparator reads its frequency | none |
| Calibrated sculk sensor filtering vibrations by its input power | none |
| Powered rail and activator rail power runs along up to 8 rails | `receivers`, `minecarts`, `tnt-minecarts`, `command-carts` |
| Detector rail powers while a cart is on it; comparator reads the cart's container | `rails`, `detector-carts`, `sources` |
| Rails curve and slope to their neighbours as set or placed | `receivers`, `minecarts` (partly: flat joins) |
| Doors, trapdoors and fence gates opened by hand; iron ones not | `use`, `sculk-uses`, `doors` |
| Doors, trapdoors, fence gates and copper bulbs follow redstone power | `receivers`, `comparators` |
| Copper doors and copper trapdoors | none |
| Note block played by use and by power; tuned by use; instrument from the block below | `use`, `receivers`, `sculk`, `allay-notes` |
| Note block under a mob or player head plays the head's sound | none |
| Bell rung by use, power, arrow and wind charge | `use`, `receivers`, `bell`, `arrow-targets` |
| Redstone lamp lights at once and goes off a few ticks later | `redstone`, `use`, `sources`, `plates` |
| TNT primed by power, by another's explosion, by a burning arrow | `tnt`, `dispensers` |
| Buttons pressed by hand and by arrows (wood only), released after their time | `use`, `arrow-buttons`, `sources`, `sculk-uses` |
| Lever toggled by hand | `use`, `sources`, `sculk-uses`, `blasts` |
| Pressure plates (wood, stone, weighted) pressed by entities and items | `plates`, `sources` |
| Tripwire tripped by entities, cut with shears, hooks detach and reconnect | `trips`, `sources`, `dig`, `place-more` |
| Wind charge burst flips doors, trapdoors, gates, levers, buttons, bells, candles | `blasts` |

### Plants (blocks.md)

| Behaviour | Sessions |
|---|---|
| Wheat, carrots, potatoes, beetroots and torchflower crops grow by random ticks, by moisture | `crops` |
| Farmland wets by water, dries and reverts to dirt (pushing what's on it up) | `crops`, `farmland-dry` |
| Farmland trampled by falling players and mobs (mob griefing on and off) | `crops`, `eggs`, `eggs-kept` |
| Ravager walking through crops breaks them | none |
| Sapling grows into a tree by random ticks | `growth` (partly: oak) |
| Bone meal on saplings: oak, birch by flowers (bee nest chance), 2x2 spruce | `bone-meal` |
| Other trees and big plants: jungle and dark oak 2x2, acacia, cherry, pale oak, mangrove propagule, azalea, huge fungus from nylium | `trees` |
| Pumpkin and melon stems grow and set fruit on free ground | `growth`, `bone-meal`, `stem-fruit` |
| Sugar cane grows by water and breaks without it | none |
| Cactus grows by random ticks | `growth` |
| Cactus breaks beside a block and hurts entities touching it | none |
| Bamboo shoot grows into a stalk; placed on a shoot | `growth`, `place-more`, `bone-meal` |
| Kelp, seagrass and sea pickles grow; bone meal and dispensed bone meal under water | `growth`, `bone-meal`, `dispense-meal`, `sponge-kelp` |
| Vines spread over walls and down | `growth` (partly: one vine for 10 s) |
| Twisting and weeping vines grow; shears stop them | `growth`, `bone-meal`, `block-tools`, `nether-vines` |
| Cave vines grow and fruit; glow berries picked by use | `growth`, `bone-meal`, `hive-shear` |
| Sweet berry bushes grow, picked by use, slow and hurt mobs | `growth`, `hive-shear`, `bushes`, `fox-berries` |
| Chorus flower grows on end stone; arrow breaks it | `growth`, `arrow-blocks` |
| Chorus plant breaks in a chain when its support goes | none |
| Nether wart grows on soul sand; cocoa grows on jungle logs | `growth`, `bone-meal` |
| Mushrooms spread in the dark, pop in light, grow huge by bone meal | none |
| Grass dies to dirt under a block | `growth`, `crops`, `snowy-soils` |
| Grass and mycelium spread onto dirt in light | `snowy-soils` (partly: mycelium) |
| Nylium spread by bone meal; nylium dies under a block | `bone-meal`, `growth` |
| Leaves decay away from logs (non-persistent leaves) | `leaves-decay`, `leaf-kinds` |
| Bone meal on flowers, grass, ferns, sunflowers, pink petals, glow lichen, pale moss carpet; fails on stone | `bone-meal` |
| Tall flowers placed and broken in both halves; bone meal dropping a copy | `tall-flowers` |
| Nether sprouts and spore blossoms dropping as their support goes; sprouts taken only by shears | `sprouts-blossoms` |
| Dead bushes, short dry grass grown tall, firefly bushes, nether roots, mangrove roots, cactus flowers and sulfur spikes placed | `dry-plants` |
| Corals and coral fans dying out of water; dead corals placed | `corals` |
| Podzol and mycelium snowy under snow, and back | `snowy-soils` |
| Bone meal on moss block, rooted dirt, small and big dripleaf, hanging roots | none |
| Pitcher crop grows over two blocks | `growth`, `bone-meal` |
| Eyeblossoms shut by day and open by night | `growth` (partly: shutting by day) |
| Bee in an open eyeblossom poisoned | none |
| Big dripleaf tilts under weight and by power, resets | `dripleaves`, `arrow-targets`, `receivers` |
| Lily pad placed on water | `water-placing` |
| Boat breaks a lily pad it hits | none |
| Wither rose withers entities in it | `bushes` |
| Dried ghast rehydrates in water | `growth`, `douse` |
| Pointed dripstone grows by random ticks under water | `growth` (partly: drips only) |

### Containers (blocks.md)

| Behaviour | Sessions |
|---|---|
| Chest opened, clicked and closed; lid sounds; large chest joins | `use_containers`, `place_creative`, `copper-chests` |
| Chest won't open under a solid block or a sitting cat | `use_containers`, `cat-blocks` |
| Trapped chest powers while open | `use_containers`, `sources` |
| Ender chest opened | `use_containers` |
| Barrel opened, holds and drops its stack | `use_containers`, `spill`, `hoppers` |
| Shulker box lid pushes entities; box keeps contents when broken | `lids`, `lid-ceiling`, `box-break`, `use_containers`, `lid-riders` |
| Hopper pushes into and pulls from containers, sides and tops, with cooldown | `hoppers`, `tickers`, `crafter-into` |
| Hopper picks up items and reaches minecarts and chest boats | `hopper-entities`, `hopper-minecarts` |
| Hopper locked by redstone | `receivers` |
| Hoppers with composters, decorated pots, chiseled bookshelves, shelves, crafters and jukeboxes | `composter-hoppers`, `pot-hoppers`, `bookshelf-hoppers`, `jukebox-hoppers` |
| Dropper drops an item or puts one into a container in front | `dispensers` |
| Dispenser behaviours: projectiles, buckets, bottles, glowstone, flint and steel, TNT, pumpkin, honeycomb, fire and wind charges | `dispensers`, `dispense-rockets`, `dispense-meal` |
| Dispenser equips, saddles, shears, spawns from eggs, places boats, carts, skulls and shulker boxes | `dispense-entities`, `dispense-vehicles`, `dispense-shears-skulls`, `placed-components` |
| Dispensed projectile takes its item's enchantment effects | `enchant-inline-spawned` |
| Brewing stand brews, takes fuel and bottles from hoppers | `brewing`, `hoppers`, `tickers` |
| Furnace, blast furnace and smoker smelt and burn fuel; experience when broken | `furnaces`, `furnace-menu`, `spill` |
| Chiseled bookshelf takes and gives books by the slot hit | `use_books`, `bookshelf-hoppers`, `comparators` |
| Shelves swap stacks with the hotbar, powered shelves join | `use_books`, `shelf-hoppers`, `receivers` |
| Decorated pot takes items, wobbles, cracks when broken | `use_books`, `pot-break`, `arrow-blocks`, `pot-hoppers`, `growth-particles` |
| Decorated pot broken by a non-arrow projectile | `thrown-blocks`, `charge-blocks`, `rocket-blocks` |
| Crafter crafts on a pulse, slots toggled, result ejected into containers | `crafter-craft`, `crafter-menu`, `crafter-into`, `crafter-hoppers` |
| Copper chests join by oxidation, wax both halves | `copper-chests`, `copper-golems` |
| Jukebox plays, stops at the song's end, powers by signal | `use_books`, `tickers`, `jukebox-hoppers`, `spill` |
| Lectern holds a book, pages turned, comparator pulse, book taken | `use_books`, `lectern-menu`, `spill`, `lectern-clicks` |
| Written book on a lectern resolves its selectors, scores and NBT | none |
| Campfire cooks food, put out by shovel and water, lit by flint | `campfire-cook`, `douse`, `block-tools`, `burning` |
| Composter fills by chance and gives bone meal | `use_items`, `compost`, `composter-hoppers`, `sculk-uses` |
| Composter for a datapack item with an inline layer count | `book-compost` |
| Loot table containers filled on open, break and comparator read | `container-loot`, `loot-unpack`, `box-break`, `loot-hoppers` |
| Container with a `lock` component opened with and without the key | `locked`, `locks-vines` |
| Contents spilled when a container is broken | `spill`, `furnaces`, `menu-destroy` |
| Block entities take an item's components when placed | `placed-components` |

### Fire and explosives (blocks.md)

| Behaviour | Sessions |
|---|---|
| Fire set with flint and steel and fire charges | `block-tools`, `dispensers` |
| Fire spreads to flammable blocks and burns them away | `fire-spread` |
| Fire ages and burns out on a non-flammable block | `lightning` (partly: lightning's grass fires) |
| Fire forever on netherrack and magma; soul fire on soul sand and soil | `burning` (partly: soul fire burning a cow) |
| Fire put out by water, a splash potion and rain | `douse` (partly: no rain) |
| Lava sets nearby flammable blocks alight | none |
| Fire next to a beehive lets its bees out | `hive-fire` |
| TNT exploding: blocks broken, drops, entities pushed and hurt, chains | `tnt`, `blasts`, `crystals` |
| Explosion in water breaks nothing | `blasts` |
| Creeper, charged creeper and end crystal explosions | `blasts`, `crystals` |
| Respawn anchor explodes outside the Nether | `blasts` |
| Bed explodes when used in the Nether or End | none |
| Beehive blown up lets its bees out angry | none |
| TNT broken by an adventure-mode `can_break` item or arrow | `projectile-adventure`, `op-blocks` |
| Candles and candle cakes lit and put out | `block-tools`, `douse`, `use_items`, `dispensers` |

### Sculk (blocks.md)

| Behaviour | Sessions |
|---|---|
| Sensor hears steps, placing, breaking, landing, uses and items; goes active and cools | `sculk`, `sculk-steps`, `sculk-blocks`, `sculk-uses` |
| Wool blocks vibrations; sneaking makes none | `sculk`, `sculk-blocks` |
| Sensor hears eating and drinking, bounces and lids | `sculk-eaten`, `sculk-bounce`, `sculk-lids` |
| Sensor hears non-living entities killed by `/kill` | `kill-unliving` |
| Shrieker shrieks, warns, gives darkness, calls a warden | `sculk-shriek`, `sculk-removed`, `warden-summon` |
| Shrieker stepped on by a mob a player rides, or by a thrown item | `boat-shrieker` (partly: a boat the bot steers) |
| Catalyst blooms on a death nearby and spreads sculk and veins | `sculk-catalyst`, `orbs`, `sculk-pack`, `growth-particles` |
| Sculk charge replacing a block pushes entities up | `sculk-pack` |
| Breaking sculk drops experience | `orbs` |

### Spawners, trial spawners and vaults (blocks.md)

| Behaviour | Sessions |
|---|---|
| Mob spawner spawns near a player by its delay, range and count | `spawners`, `spawner-rules`, `spawn-boats` |
| Spawner checks each mob's spawn rules (guardians in water, light) | `spawner-kinds`, `spawner-guardians` |
| Spawner spawns equipped from a loot table | `spawner-gear` |
| Spawner minecart | `spawner-cart` |
| Spawn egg used on a spawner sets its mob | `spawn-eggs` |
| Spawner with a mob Calcite doesn't read (e.g. mannequin) | `odd-spawns` (partly: an unknown type and players) |
| Trial spawner detects players, spawns waves, ejects its reward, cools down; ominous with bad omen | `trial-spawners`, `trial-pair`, `trial-pair-mate` |
| Spawn egg used on a trial spawner | `odd-spawns` |
| Vault finds a player, shows its items, unlocks with a key, goes inactive | `vaults` |

### Portals (blocks.md)

| Behaviour | Sessions |
|---|---|
| Nether portal lit by fire inside an obsidian frame | `portal-piglins` |
| Nether portal fails in a bad frame and breaks when its frame is broken | none |
| Nether portal random ticks spawn zombified piglins | `portal-piglins` |
| Player through a nether portal: delay, search for or build the far portal | none |
| Mob, item or cart through a nether portal; far chunks not loaded | none |
| End portal frame takes an eye; ring opens the portal; comparator reads it | `eyes` |
| Player standing on a frame pushed up as an eye fills it | none |
| Player into the End portal: platform built, credits, back to spawn | `end` |
| Items, carts and boats through the End portal with cooldown | `end`, `portal-carts` |
| End gateway: exact and searched exit, cooldown, block event | `gateways` |
| Mob or item through a gateway that has no exit yet | none |

### Technical blocks (blocks.md)

| Behaviour | Sessions |
|---|---|
| Impulse, chain, conditional and repeating command blocks run | `command-blocks`, `receivers`, `comparators` |
| Command block screen edits | `command-edit` |
| Command block placed by a player (auto, tracking output, power) | `command-place`, `op-blocks` |
| Structure block save, load, rotate, integrity, corner detect | `structure-blocks` |
| Structure block placed by a player records its author | `op-blocks` |
| Jigsaw block saved and sent with its chunk | `block_entities` |
| Jigsaw block edit screen and Generate button | none |
| `place jigsaw` from a pool | `place-commands` |
| Test blocks (start, accept, fail, log) and test instance block | `place-commands` |
| Test block reset tick and `test_block` item placed | none |
| Operator blocks can't be broken or edited by non-ops | `dig_creative`, `command-edit` |

### Falling blocks (blocks.md)

| Behaviour | Sessions |
|---|---|
| Sand, gravel and red sand fall and land; stacks fall in turn | `falling` |
| Falling block onto a torch drops as an item | `falling` |
| Concrete powder hardens in water | `falling` |
| Anvil falls, hurts entities, chips; lands on hay | `falling` |
| Pointed dripstone falls, hurts, breaks; stalagmite without support breaks | `falling` |
| Landing on a stalagmite hurts more | none |
| Dripstone drips water and lava into cauldrons; mud dries to clay | `growth` |
| Falling block carrying block entity data places it | `landing-data` |
| Suspicious sand and gravel brushed and falling | `brushes` |
| Dragon egg teleports when hit or used | `dragon-egg` |

### Fluids, snow and ice (blocks.md)

| Behaviour | Sessions |
|---|---|
| Water flows, makes sources, is taken by buckets | `water_blocks`, `bucket-use`, `dispensers` |
| Lava flows (slower, 4 out in the Overworld) | `dispensers`, `bucket-use` (partly: a short flow) |
| Lava meeting water makes stone, cobblestone or obsidian; basalt over soul soil by blue ice | `fluid-mixing` |
| Waterlogging slabs and other blocks | `bucket-use`, `pane-grates` |
| Bubble columns over soul sand and magma | `bubbles` |
| Cauldrons filled and emptied by buckets and bottles; dyed armor and banners washed | `use_items`, `cauldrons` |
| Cauldron filled by rain or snow | `snow-ice` (partly: snow, not rain) |
| Sponge takes up water; wet sponge dried in a furnace | `water_blocks`, `sponge-kelp`, `furnaces` |
| Wet sponge placed in the Nether dries | none |
| Frosted ice from frost walker ages and melts | `frost`, `water_blocks` |
| Ice and snow melt by block light; water freezes and snow layers pile in cold biomes | `snow-ice` (partly: freezing and piling, not melting) |
| Powder snow holds, freezes and melts | `powder`, `snowfall`, `parrot-snow`, `cauldrons` |

### Other blocks (blocks.md)

| Behaviour | Sessions |
|---|---|
| Copper oxidises by random ticks | `growth`, `golem-statue` (partly: a copper chest and a golem) |
| Copper scraped by axes and lightning, waxed by honeycomb | `block-tools`, `lightning`, `copper-chests`, `dispensers` |
| Beacon pyramid levels, effects, beam blocked, menu payment | `beacons`, `beacon_menu`, `tickers` |
| Conduit frame, effects and hunting | `conduit` |
| Signs written, dyed, glowing, waxed, clicked; hanging signs | `signs`, `place-more`, `block_entities` |
| Sign click event whose command needs op permission | `op-blocks` |
| Banners placed with patterns, washed, looms | `use_items`, `loom`, `placed-components`, `pick-data` |
| Beehives release bees, honey levels, smoked harvest, shears | `hives`, `beehome`, `hive-shear`, `honey-smoke` |
| Beehive holding a non-bee entity | none |
| Respawn anchor charged by glowstone and dispenser | `blasts`, `dispensers` |
| Bed placed in two halves, broken whole, slept in | `place`, `dig`, `select` |
| Bouncing on a bed when falling onto it | none |
| Scaffolding placed outward and up, falls without support, broken | `scaffolding` |
| Slime and honey blocks: bounce, slide, slow | `stands`, `honey`, `stepped`, `sculk-bounce` |
| Sniffer egg placed; hatches faster on moss | `sniffer-breed` (partly: placed and read, not hatched) |
| Sniffer egg placed posts a game event a sensor hears | none |
| Turtle eggs trampled, hatch at night, zombies stomp them | `turtle-eggs`, `eggs`, `zombie-eggs` |
| Frogspawn placed on water | `tadpoles`, `water-placing` (partly: not hatched) |
| Falling block destroys frogspawn | none |
| Creaking heart spawns, ties and loses its creaking, comparator | `creaking-heart`, `creaking-hits` |
| Amethyst chimes when hit by an arrow | `arrow-blocks` |
| Amethyst or bell hit by a non-arrow projectile | `thrown-blocks`, `rocket-blocks` |
| Budding amethyst grows buds and clusters | none |
| Cake eaten by bites; candles on cake | `use_items`, `sculk-uses`, `comparators` |
| Flower pots take and give plants | `use_items`, `sculk-uses` |
| Magma hurts and redstone ore lights when stepped on | `stepped`, `magma` |
| Cobwebs slow entities | `webs` |
| Iron golem, snow golem and wither built from blocks | `golem-build`, `wither` |
| Potent sulfur gas and geysers | `potent-sulfur` |
| Copper golem statue posed by use, revived by axe | `golem-statue` |
| Huge mushroom blocks' faces hidden where they meet their kind | `mushroom-blocks` |
| Heads on walls, each kind; the dragon's and piglin's mouths opened by power | `wall-heads` |
| Copper grates and heavy cores waterlogged, chains on their axis, tinted glass, crying obsidian | `pane-grates` |
| Firework rocket landing in a block with an effect inside (fire, plates, cactus, portals, and others) | `rocket-blocks` (partly: a cactus) |

### Block placement, breaking, updates and shapes (blocks.md)

| Behaviour | Sessions |
|---|---|
| Placement orientation: stairs, slabs, double slabs, logs, doors, beds, torches, fences, furnaces | `place`, `place_creative`, `pillar-axis`, `glazed-pistons` |
| Placing into replaceable blocks; offhand; out of reach and far hits rejected | `place` |
| Placing refused where an entity is in the way | `place-blocked` |
| Hanging signs, bamboo, dripstone, pale moss carpet and tripwire hooks placed | `place-more` |
| Vine, glow lichen, sculk vein and resin clump items placed | `multiface-faces`, `multiface-place`, `locks-vines` |
| Dirt path placed where it can't stay becomes dirt | `path-placed` |
| Survival breaking: time by tool, enchantment and haste; drops; tool wear | `dig`, `dig_drops`, `pot-break`, `box-break` |
| Creative breaking; double blocks broken together | `dig_creative` |
| Spawn protection stops a non-op | `dig`, `dig_drops` |
| Tools on blocks: strip, path, till, scrape, wax, debug stick | `block-tools`, `pillar-axis` |
| Shape updates: fences, panes, walls and chests joining | `place_creative`, `pane-grates` |
| Blocks that can no longer survive break (torch without support, path under a slab) | `place_creative`, `path-dirt`, `falling` |
| Pick block with and without data | `picks`, `pick-data` |
| Scheduled block ticks saved and resumed after a load | `redstone`, `comparators` |
| Block entities sent with chunks and updated | `block_entities` |

## Server, protocol and world-wide systems

### Protocol: serverbound packets (systems.md)

| Behaviour | Sessions |
|---|---|
| Handshake, status request and ping (`StatusRequest`, `PingRequest` in status) | `compressed`, `uncompressed` |
| Login `Hello` and `LoginAcknowledged` (offline mode) | `compressed`, `uncompressed`, `inventory`, `saved` |
| Login `Key` (encryption response, online mode) | none |
| Login `CustomQueryAnswer` | none |
| Configuration: brand payload, `ClientInformation`, `SelectKnownPacks`, `FinishConfiguration`, keep-alive and pong | `compressed`, `saved`, `rewards`, `select` |
| Configuration: `ResourcePack` response and `AcceptCodeOfConduct` | none |
| Play `KeepAlive` and `Pong` answered | `villagers`, `raid`, `breed`, `hearsay` |
| `AcceptTeleportation` and `MovePlayer` Pos/PosRot/Rot | `compressed`, `checks`, `items`, `select` |
| `MovePlayer` StatusOnly (on-ground change without moving) | none |
| `ClientTickEnd` and `PlayerLoaded` | `compressed`, `checks`, `death`, `end` |
| `ChunkBatchReceived` (chunk rate) | `compressed`, `saved`, `striders` |
| `Chat` (unsigned) | `compressed`, `uncompressed`, `saved` |
| `ChatCommand` | `talk`, `select`, `world-commands`, `compressed` |
| `ChatCommandSigned`, `ChatSessionUpdate`, `ChatAck` | none |
| `CommandSuggestion` | `talk`, `select`, `world-commands` |
| `ClientCommand` PERFORM_RESPAWN | `death`, `duel`, `hardcore`, `end` |
| `ClientCommand` REQUEST_STATS (statistics screen) | none |
| `ClientCommand` REQUEST_GAMERULE_VALUES | `rule-values`, `rule-screen` |
| `ClientInformation` in play (settings or skin layers changed) | none |
| `Attack` | `attack`, `sweep`, `duel`, `enchant` |
| `Interact` (use and interact-at on entities) | `villager`, `wolf-tame`, `leads`, `boats` |
| `Punch` (swing at air) | `duel` |
| `PlayerAction` dig start/abort/stop | `dig`, `dig_drops`, `dig_creative` |
| `PlayerAction` drop item, drop stack, swap hands | `items`, `dig`, `swim` |
| `PlayerAction` release use item, stab | `bow-shots`, `eaten`, `spear-jab` |
| `UseItemOn` | `use`, `place`, `place_creative`, `use_items` |
| `UseItem` | `bow-shots`, `splash`, `egg-throws`, `eaten` |
| `SetCarriedItem` | `duel`, `enchant`, `stand-hits` |
| `SetCreativeModeSlot` | `inventory`, `dig` |
| `ContainerClick` | `clicks`, `use_containers`, `crafts` |
| `ContainerButtonClick` | `enchanting`, `stonecutter`, `loom`, `lectern-menu` |
| `ContainerClose` | `use_containers`, `furnace-menu` |
| `ContainerSlotStateChanged` | `crafter-menu` |
| `SelectBundleItem` | `bundles` |
| `PlaceRecipe` | `recipe-book` |
| `RecipeBookChangeSettings`, `RecipeBookSeenRecipe` | `picks`, `recipe-book` |
| `RenameItem` | `anvil` |
| `SelectTrade` | `villager` |
| `SetBeacon` | `beacon_menu` |
| `EditBook` (write and sign) | `picks` |
| `SignUpdate` | `signs` |
| `PickItemFromBlock`, `PickItemFromEntity` | `picks`, `pick-data` |
| `BlockEntityTagQuery`, `EntityTagQuery` | `picks` |
| `ChangeDifficulty`, `LockDifficulty` | `picks` |
| `SetGameRule` | `picks`, `rule-screen-told` |
| `SeenAdvancements` | `picks` |
| `PlayerCommand` sprint, glide, leave bed, ride jump, open vehicle inventory | `sweep`, `glide`, `select`, `leaps`, `horseinv` |
| `PlayerInput` (sneak, steering keys) | `minecarts`, `camel-ride`, `strider-ride`, `scaffolding` |
| `MoveVehicle` | `strider-ride`, `boats`, `happy-ghast-ride` |
| `PaddleBoat` | `boats`, `dolphin-boats` |
| `PlayerAbilities` (creative flight toggled) | none |
| `ChangeGameMode` (F3+F4 switcher) | none |
| `TeleportToEntity` (spectator menu teleport) | none |
| `SetCommandBlock`, `SetCommandMinecart` | `command-edit` |
| `SetStructureBlock` | `structure-blocks` |
| `TestInstanceBlockAction` | `place-commands` |
| `SetTestBlock` | none |
| `SetJigsawBlock`, `JigsawGenerate` | none |
| `DebugSubscriptionRequest` | `debug-views` |
| `PingRequest` in play (answered with pong) | `rule-screen` |
| `ConfigurationAcknowledged` in play (disconnect) | none |
| `ResourcePack` response in play | none |
| `CustomClickAction` (dialog button) | none |
| `CustomPayload` in play | none |

### Protocol: clientbound packets never sent (systems.md)

| Behaviour | Sessions |
|---|---|
| Game rules screen gets values (`GameRuleValues`) | `rule-values`, `rule-screen` |
| Debug values and events for an op's debug renderers | `debug-views` |
| Low disk space warning to admins | none |
| View or simulation distance changed while running (`SetChunkCacheRadius`, `SetSimulationDistance`) | none |
| Pong answer to a play ping request | `rule-screen` |

### Login, status, configuration and the player list (systems.md)

| Behaviour | Sessions |
|---|---|
| Server list status response (MOTD, version) and ping with nobody on | `compressed`, `uncompressed` |
| Server list with players on: count, sample names, hidden or anonymous players | none |
| Legacy (pre-1.7) server list ping | none |
| Outdated client refused | `compressed`, `uncompressed` |
| Invalid player name refused | `compressed`, `uncompressed` |
| Player not on the whitelist refused | `compressed`, `uncompressed` |
| Compression set at login, or off | `compressed`, `uncompressed` |
| Online-mode encryption and session authentication | none |
| Second login with the same UUID kicks the first | none |
| Server full (`max-players`) refused, ops bypassing | none |
| Configuration: registries, tags, known packs, feature flags sent | `compressed`, `saved`, `new-minecarts` |
| Configuration with world data packs (their registries, tags, functions) | `rewards`, `select`, `place-commands` |
| Required resource pack declined, pack prompt | none |
| Code of conduct and server links in configuration | none |
| Player info added for a second player, join message | `duel`, `talk`, `watched-uses` |
| Player leaves: list removal, leave message | `duel`, `talk` |
| Game mode change shown in the list | `select` |
| Latency updates in the list | `villagers`, `raid` (partly: long sessions, one player) |
| Team prefix, colour and name in the list | `rivals`, `teammates`, `world-commands` |
| Hat layer toggled, broadcast to others | none |
| Player who doesn't allow listing | none |

### server.properties (systems.md)

| Behaviour | Sessions |
|---|---|
| `difficulty` at each level | `death_peaceful`, `split`, `enchant`, `night_hard` |
| `hardcore` | `hardcore` |
| `spawn-protection` against a non-op | `dig`, `dig_drops` |
| `network-compression-threshold` | `uncompressed` |
| `view-distance`, `simulation-distance` (equal) | `compressed`, `mooshrooms`, `end` |
| `level-type` flat, a saved normal world, `level-seed`, `generate-structures` off | `compressed`, `saved`, `locate` |
| `white-list` on by default | `compressed` |
| `pause-when-empty-seconds` | `compressed`, `terrain` (partly: before the first join) |
| `gamemode` for a new player | `compressed` (partly: survival default) |
| `force-gamemode` | none |
| `motd`, `enable-status`, `hide-online-players` | none |
| `max-players` | none |
| `enforce-whitelist` | none |
| `online-mode`, `prevent-proxy-connections`, `enforce-secure-profile` | none |
| `allow-flight` | `checks` (partly: default off, kicked for floating) |
| `player-idle-timeout` | none |
| `op-permission-level`, `function-permission-level` | `function-permission` (partly: `function-permission-level`) |
| `entity-broadcast-range-percentage` | `broadcast-range` |
| `max-world-size` | none |
| `max-chained-neighbor-updates` | none |
| `rate-limit`, chat and command spam thresholds | none |
| `require-resource-pack`, `resource-pack` | none |
| `initial-enabled-packs`, `initial-disabled-packs` | none |
| `region-file-compression`, `sync-chunk-writes` | none |
| `accepts-transfers` | `world-commands` (partly: `transfer` to no one) |
| `broadcast-console-to-ops`, `log-ips` | none |
| `generator-settings`, other `level-type` presets | `flat-layers`, `preset-debug`, `preset-single-biome`, `pack-preset` |
| `max-tick-time` watchdog | none |
| Management server keys | none |
| `text-filtering-config` | none |

### Chat (systems.md)

| Behaviour | Sessions |
|---|---|
| Unsigned chat message broadcast | `compressed`, `uncompressed`, `saved` |
| Signed chat: session key, signatures, chain, last-seen acks | none |
| Unknown command error | `compressed`, `uncompressed` |
| `/msg`, `/tell` to a player and to no one | `talk`, `select` |
| `/teammsg` | `talk` |
| `/me` | `talk` |
| `/say` with selectors | `select` |
| `/tellraw` components (selectors, scores, translations, hover) | `select` |
| `/title` of each kind | `select` |
| `/list` | `talk` |
| Command suggestions (tab completion) | `talk`, `select`, `world-commands` |
| Command tree by permission (op and not) | `talk`, `select` |
| Command feedback broadcast to other ops | none |
| Death and kill messages, team visibility | `zombie`, `duel`, `rivals`, `thorns` |
| Advancement announced in chat | `dig_drops` (partly) |
| Client chat visibility off or commands only | none |
| Kicked for chat spam | none |
| Text filtering of chat, signs and books | none |

### Server lifecycle (systems.md)

| Behaviour | Sessions |
|---|---|
| Start on a saved world, spawn chunks loaded and ticking from the first ticks | `saved`, `forced`, `terrain` |
| World data packs loaded at start, `#minecraft:load` and `#minecraft:tick` functions | `select`, `rewards` |
| `/reload` | `select` |
| `/datapack list` | `select` |
| `/datapack enable`, `disable` | none |
| `/function`, macros, `/schedule`, `/return` | `select` |
| `/save-all`, `/save-off`, `/save-on` | `world-commands` |
| Periodic autosave | none |
| `/stop` with players on (kicked, saved) | none |
| eula.txt check | none |
| `server.Main` options (`--forceUpgrade`, `--bonusChest`, `--demo`, ...) | none |
| Demo mode | none |
| Bonus chest on a new world | none |
| Crash reports | none |

### Game rules (systems.md)

| Behaviour | Sessions |
|---|---|
| `/gamerule` query and set, fails when unchanged | `gamerules`, `picks` |
| Rules sent to players on change (`reduced_debug_info`, `immediate_respawn`, `limited_crafting`, `locator_bar`) | `gamerules`, `rule-screen-told` |
| `advance_time` off and on | `gamerules` |
| `advance_weather` off | none |
| `allow_entering_nether_using_portals` off | none |
| `block_drops` off and on | `dig`, `dig_drops` |
| `*_explosion_drop_decay` | `tnt`, `blasts`, `crystals` (partly: defaults only) |
| `command_blocks_work` off, `command_block_output` | `command-blocks` (partly: defaults) |
| `drowning_damage`, `fall_damage`, `fire_damage`, `freeze_damage` on | `choke`, `fall`, `burning`, `powder` |
| `drowning_damage`, `fall_damage`, `fire_damage`, `freeze_damage` off | none |
| `elytra_movement_check`, `player_movement_check` | `checks` (partly: on) |
| `ender_pearls_vanish_on_death` | none |
| `entity_drops` off | none |
| `fire_spread_radius_around_player` | none |
| `forgive_dead_players` on and off | `ender-forgive`, `ender-grudge`, `forgive-death` |
| `global_sound_events` | `wither`, `fight-kill` (partly: default) |
| `keep_inventory` on at death | none |
| `immediate_respawn` on at death | none |
| `lava_source_conversion`, `water_source_conversion` | `fluid-mixing` |
| `limited_crafting` stopping a locked recipe | `limited-crafting` |
| `log_admin_commands`, `send_command_feedback` off | `rule-screen` (partly: `send_command_feedback`) |
| `max_block_modifications`, `max_command_sequence_length` | `select` (partly: limits hit by a big fill), `command-limits` |
| `max_command_forks` | `command-limits` |
| `max_entity_cramming` | `cram`, `picks` |
| `max_minecart_speed` | `new-minecarts` |
| `max_snow_accumulation_height` | none |
| `mob_drops` off | `jockeys` |
| `mob_griefing` off and on | `silverfish-kept`, `eggs-kept`, `dragon-griefing`, `enderman` |
| `natural_health_regeneration` off and on | `use_items`, `buried` |
| `players_nether_portal_*_delay` | `select` (partly: defaults) |
| `players_sleeping_percentage` | `select` (partly: default, spectator skipped) |
| `projectiles_can_break_blocks` | `arrow-blocks` (partly: on) |
| `pvp` off | none |
| `raids` off | none |
| `random_tick_speed` | `farmland-dry`, `growth`, `crops` |
| `respawn_radius` above 0 | none |
| `show_advancement_messages` off | `feed`, `attack` |
| `show_death_messages` off | none |
| `spawn_mobs`, `spawn_monsters` | `mooshrooms`, `night`, `siege`, `nightmares` |
| `spawn_phantoms`, `spawn_patrols`, `spawn_wandering_traders` | `nightmares`, `siege` |
| `spawn_wardens` | `warden-summon` (partly: default) |
| `spawner_blocks_work` off | none |
| `spectators_generate_chunks` off | `spectator-chunks` |
| `spread_vines` off | none |
| `tnt_explodes` off | none |
| `universal_anger` | `ender-hit` |

### Raids (systems.md)

| Behaviour | Sessions |
|---|---|
| Bad omen in a village becomes a raid omen, raid starts after it | `raid` |
| Raid bar shown during the countdown | `raid` |
| First wave spawns with a banner leader | `raid-wave` |
| Raid bar follows the raiders' health | `raid-hurt` |
| Leader killed, banner dropped and taken by a new leader | `raid-banner` |
| Villagers ring the bell and hide | `raid-villagers` |
| Later waves, bonus wave by omen level | `raid-victory` (partly: normal) |
| Raid won: bar "Victory", hero of the village given | `raid-victory` |
| Raid lost: all villagers dead or time out, raiders celebrate | none |
| Patrol raiders joining a nearby raid | none |
| Raid omen from an ominous bottle | none |
| Raid stopped on peaceful or with `raids` off | none |
| Wave spot in an unloaded chunk | none |
| Hero of the village gifts | `hero-gifts` |
| Raid saved and reloaded across a restart | none |

### Dragon fight and end credits (systems.md)

| Behaviour | Sessions |
|---|---|
| New fight scans the arena and makes the exit portal | `fight` |
| Boss bar shown to players about the arena | `fight-bar` |
| Dragon killed: portal active, gateway, egg on the first kill | `fight-kill` |
| Respawn with four crystals, spikes rebuilt, new dragon | `fight-respawn` |
| Respawn aborted by breaking a crystal | `fight-abort` |
| Crystal destroyed hurts the dragon, it strafes | `fight-crystal` |
| Dragon phases: hold, charge, strafe, landing, breath | `dragon-flight`, `dragon-charge`, `dragon-strafe`, `dragon-breath` |
| Dragon healed by crystals, dying, experience | `dragon`, `dragon-death` |
| Dragon breaking blocks with mob griefing | `dragon-griefing` |
| Dragon killed by `/kill` | `dragon-command-kill`, `dragon-kill-command` |
| Later kill: no egg, less experience | none |
| All 20 gateways used up over several kills | none |
| Credits on the first exit, respawn keeping inventory | `end` |
| Second exit without credits | `end` |
| Pearl through the exit portal when its owner hasn't seen the credits | `end-pearl` |
| Entities through end portals and gateways | `end`, `gateways` |

### Advancements (systems.md)

| Behaviour | Sessions |
|---|---|
| Combat and kill triggers (`player_killed_entity`, `killed_by_arrow`, `target_hit`) | `arbalistic`, `bullseye`, `kill-blows` |
| Location, item and riding triggers | `adv-reach`, `piglin-shiny` |
| Tick trigger with experience, loot and function rewards | `rewards` |
| `/advancement grant` and `revoke` | `world-commands` |
| Advancement tab seen | `picks` |
| Recipes unlocked as items are picked up | `crafts`, `clicks` (partly) |
| Advancement announced in chat | `dig_drops` (partly) |
| Advancement selector argument | `select` |
| Inline loot table in rewards | `adv-tags` |
| Recipe tag and loot table tag criteria | `adv-tags` |
| Killing blow that isn't a mob's death, damage type tags | none |
| Progress saved and loaded across a rejoin | none |

### Saving and loading (systems.md)

| Behaviour | Sessions |
|---|---|
| Chunks, block entities and lighting read and saved | `saved`, `terrain`, `block_entities` |
| Scheduled ticks waiting in the save | `redstone`, `comparators` |
| Entities saved with chunks and read back | `items_saved`, `linger`, `asleep` |
| Player data read on join and saved on leave | `inventory`, `dosed`, `death` |
| Player saved riding, restored on rejoin | `ride-save`, `mannequin-back`, `ride-clash-back` |
| A vehicle's rider left out on rejoin as its UUID is taken | `ride-clash`, `ride-clash-back` |
| A player's saved place that reads only in part, logged | `saved-place` |
| Last attacker saved | `hurt-save` |
| Scoreboard, boss bars and stats saved data read | `scores`, `teammates`, `bossbars`, `nightmares` |
| Saved POIs and claimed structure starts read | `locate-saved`, `explorer-claimed` |
| Dragon fight saved data read | `end`, `fight-bar`, `fight-kill` |
| level.dat spawn and hardcore flag | `saved`, `hardcore` |
| `save-all flush` | `world-commands` |
| Data from an older version upgraded (DataFixer) | none |
| Region compression other than deflate | none |
| Corrupt chunk or IO error handling | none |
| Rejoining on a vehicle Calcite keeps but doesn't run | none |

### Respawn and death (systems.md)

| Behaviour | Sessions |
|---|---|
| Killed by a mob: message, drops, experience | `zombie`, `death` |
| Killed by a player, respawn | `duel`, `rivals` |
| Death in a wall, respawn at the world spawn | `death` |
| Peaceful healing after respawn | `death_peaceful` |
| Cramming death | `cram` |
| Hardcore death to spectator | `hardcore` |
| Respawn at a bed, obstructed bed, `/spawnpoint` | `select` |
| Respawn at a respawn anchor (charge used) | none |
| Respawn after the credits | `end` |
| Death with `keep_inventory` | none |
| Death with `immediate_respawn` | none |
| Respawn spread with `respawn_radius` above 0 | none |
| Death in the Nether or End, respawn in the Overworld | none |
| Totem saves from death | `undying` |
| Neutral mobs forgive the dead player | `ender-forgive`, `ender-grudge`, `forgive-death` |
| Curse of vanishing removed on death | `death` |

### Chunk sending and tracking (first audit: done)

| Behaviour | Sessions |
|---|---|
| Chunks sent in batches around a joining player, rate acknowledged | `compressed`, `saved`, `terrain` |
| Chunks sent and forgotten as the player crosses chunks | `requeue`, `striders` |
| Chunks sent after a teleport or dimension change | `tp-dimension`, `end`, `striders` |
| Entities added and removed as they come in and out of range | `requeue`, `kill-blows` (partly) |
| Tracking range per entity type | `kill-blows` (partly), `broadcast-range` |
| `entity-broadcast-range-percentage` scaling | `broadcast-range` |
| Block and block entity updates sent to watching players | `redstone`, `block_entities`, `watched-uses` |
| A player's moves and animations seen by another | `duel`, `watched-uses`, `glide` |
| Forced chunks (`forceload`) | `forceload`, `forced` |
| Simulation distance below view distance | none |
| Client view distance below the server's | none |
| Spectator chunk loading | `spectator-chunks` |

### Ticking (first audit: done)

| Behaviour | Sessions |
|---|---|
| `/tick freeze`, `step`, `unfreeze` | `world-commands` |
| `/tick rate` | `world-commands` |
| `/tick sprint` running and its report | none |
| `/tick query` | none |
| Frozen world with a player moving in it | `world-commands` (partly) |
| Entity tick order as chunks start and stop ticking | `requeue` |
| A player's tick: item cooldowns ending before health is sent; a level-up sound before the slot | `tick-order` |
| Scheduled and random block ticks | `redstone`, `crops`, `growth` |

### Difficulty (first audit: done)

| Behaviour | Sessions |
|---|---|
| Difficulty from server.properties | `night_hard`, `split`, `death_peaceful` |
| `/difficulty` query and set | `world-commands` |
| Client difficulty change and lock | `picks` |
| Switching to peaceful removes monsters | none |
| Local difficulty: mob gear and enchantments | `night_hard`, `zombie-fire` |
| Hard-only behaviour (reinforcements, villager conversion) | `reinforcements`, `zombie-convert-hard` |
| Hunger and starvation by difficulty | `choke`, `death_peaceful` |

### Weather and the day cycle (first audit: done)

| Behaviour | Sessions |
|---|---|
| `/weather` rain, thunder, clear, with durations | `select`, `channeling` |
| Rain and thunder levels ramping | `channeling` |
| Natural weather cycle | `weather-cycle` |
| Natural lightning in a thunderstorm, skeleton trap spawned by it | `thunder` (partly: no skeleton trap, as no mob spawns) |
| Rain effects: fire put out, snow layers, cauldrons filled | `snow-ice` (partly: snow layers and cauldrons) |
| `/time` set, add, query, pause, rate, clocks | `select` |
| Daylight changing through the day | `tickers`, `daylight` |
| Sleeping through the night | `select` |
| Undead burning in daylight | `daylight`, `skeleton-sun` |
| Phantoms after nights without sleep | `nightmares` |

### World border (first audit: done)

| Behaviour | Sessions |
|---|---|
| `/worldborder` set, add (moving), center, damage, warning | `world-commands` |
| Border read from the save and sent on join | `arrow-border` |
| Projectiles bouncing off the border | `arrow-border`, `hook-border` |
| Player outside the border hurt | `border-hurt` |
| Player kept inside, moves past it refused | none |
| Blocks can't be placed or broken outside | `border-hurt` (partly: placing) |
| Nether border scaled | none |

### Keep-alive and disconnects (first audit: done)

| Behaviour | Sessions |
|---|---|
| Keep-alive sent and answered in play | `villagers`, `raid`, `hearsay` |
| Keep-alive timeout kicks | none |
| Player leaves: removed, list updated, data saved | `duel`, `compressed` |
| Kicked for floating | `checks` |
| Kicked for attacking an item | `attack` |
| Moved too quickly or wrongly, sent back | `checks` |
| `/kick` of an online player | none |
| Idle timeout kick | none |
| Malformed packet disconnect | none |
| `/transfer` of an online player | none |

### Whitelist, bans and ops (first audit: done)

| Behaviour | Sessions |
|---|---|
| Whitelist refuses an unlisted login | `compressed`, `uncompressed` |
| `/whitelist` add, remove, list, on, off, reload | `world-commands` |
| `/ban`, `/ban-ip`, `/banlist`, `/pardon` of offline names | `world-commands` |
| Banned or IP-banned player refused at login | none |
| Ban of an online player kicks them | none |
| `/op`, `/deop` of offline names | `world-commands` |
| Op or deop of an online player: command tree and permission resent | none |
| Ops at levels 1 to 3 | none |
| Op bypassing spawn protection | `dig` |
| Non-op refused op commands | `talk` |

### RCON and query (first audit: done)

| Behaviour | Sessions |
|---|---|
| RCON login and commands | none |
| GS4 query basic and full stat | none |
| `broadcast-rcon-to-ops` | none |

## Areas the first audit called done

### Scoreboard (first audit: done)

| Behaviour | Sessions |
|---|---|
| Saved scoreboard loaded and sent on join: objectives, scores, display slots | `scores`, `rivals`, `talk` |
| Scoreboard saved to `scoreboard.dat` (scores sorted, locked triggers, per-score display and format) | `scores`, `select`, `rivals` (every config compares it) |
| `scoreboard objectives add/remove/list`, duplicate and unknown criteria refused | `select` |
| `objectives modify` display name, render type hearts, displayautoupdate | `select`, `scores` |
| Number formats: styled, fixed, blank, on the objective and per score | `scores`, `select` |
| `players display name/numberformat` for one holder | `select`, `scores` |
| Display slots sidebar, list, below_name, set and cleared | `select`, `scores`, `rivals` |
| Team-coloured sidebars (`sidebar.team.<color>`) | `scores`, `rivals` |
| `players set/add/remove/get/list/reset`, fake `#holders` | `select`, `entity-commands` |
| `players operation` math | `select` (partly: `+=`, `/=` by a missing score, `><`, `%=`; not `-=`, `*=`, `=`, `<`, `>`) |
| Scores of non-player entities by UUID, cleared when the entity dies | `entity-commands`, `world-commands` |
| `/trigger` of an enabled trigger, then locked; refused for disabled, non-trigger and missing objectives | `talk`, `select` |
| `/trigger <obj> add N` and `set N` | none |
| `players enable` and its suggestions | `select` |
| Score holder `*` in commands (`players reset *`, `operation * ...`) | none |
| `*` and selectors in `score` text components | `select`, `entity-commands` (partly: tellraw only) |
| Read-only criteria refuse `players set` (health) | `select` |
| `deathCount` counts a death | `rivals`, `scores` (partly: saved value only) |
| `playerKillCount`, `totalKillCount` on kills | `rivals` |
| `teamkill.<color>`, `killedByTeam.<color>` | `rivals` |
| health, food, air, armor, xp, level criteria set on first tick | `scores` |
| health/food/air/armor/xp/level scores following live changes (hurt, eating, levelling) | `select` (partly: health score after `kill` respawns, not displayed) |
| `minecraft.custom:...` stat criteria counting | `scores` (partly: leave_game on leaving), `select` (partly: jump objective added) |
| `minecraft.mined/used/crafted/broken/picked_up/dropped/killed/killed_by:...` criteria | none |
| `execute if score`, `store result/success score` | `select`, `command-blocks`, `score-compare` |
| `@a[scores={...}]` selector filter | `select` |
| Score and team conditions in loot predicates | `loot-predicates`, `loot-entity-predicates` |
| Score packets only for displayed objectives (start/stop tracking as slots change) | `select` (partly) |

### Teams (first audit: done)

| Behaviour | Sessions |
|---|---|
| `team add/remove/list/join/leave/empty` and their failures | `world-commands` |
| `team modify` color, prefix, suffix, displayName and the team packets | `world-commands`, `scores` |
| `team modify` friendlyFire, seeFriendlyInvisibles, nametagVisibility, deathMessageVisibility, collisionRule packets | `world-commands`, `scores` |
| Saved teams loaded, sent on join and saved | `scores`, `rivals`, `teammates` |
| friendlyFire off: teammate's melee hits and sweep don't hurt | `teammates` |
| friendlyFire off with arrows, tridents, splash potions between teammates | none |
| collisionRule never and pushOwnTeam between players | `teammates`, `rivals` |
| deathMessageVisibility hideForOtherTeams / never | `rivals` (partly: hideForOtherTeams) |
| Team-coloured names in chat and death messages | `talk`, `rivals` |
| `teammsg` to the sender's team | `talk` |
| `@a[team=...]` selector filter | `select` |
| Waypoints (locator bar) take the team's colour | `rivals` |
| Mobs on teams: `team join` of entities, allies not targeted, pets in the owner's team, shulker team defense, vexes joining the evoker's team | `team-allies`, `wolf-team`, `shulker-team`, `evoker-vexes` |
| Team in loot and entity predicates | `loot-predicates`, `loot-entity-predicates` |

### Raids (first audit: done)

| Behaviour | Sessions |
|---|---|
| Bad omen in a village becomes a raid omen | `raid` |
| Raid omen ending starts the raid; raid bar shown with its cooldown | `raid`, `raid-wave` |
| `raid_trigger` stat and raids saved to `raids.dat` | `raid`, `raid-wave` |
| First wave spawned about the village on normal, the wave horn | `raid-wave`, `raid-hurt` |
| Raid captain with the ominous banner; banner dropped and taken up by another raider | `raid-banner` |
| Raid bar shows raiders' health as they're hurt | `raid-hurt` |
| Villagers ring the bell and hide in the raid | `raid-villagers` |
| Raiders heading for the village and fighting villagers and players | `raid-villagers` (partly: first wave arriving only) |
| Later waves: ravagers with riders, witches, evokers, per-difficulty group sizes | `raid-victory` (partly: spawned and killed on normal) |
| Wave count per difficulty (easy, hard) and bonus wave by omen level | `raid-victory` (partly: normal and its bonus wave) |
| Raid victory: hero of the village given, `raid_win`, bar "Victory" | `raid-victory` |
| Raid loss: villagers gone or timeout, raiders celebrate, bar "Defeat" | none |
| Raid stopped on peaceful or when the village is gone | none |
| Raid loaded from `raids.dat` mid-raid | none |
| Patrol raiders joining a nearby raid; raiders not despawning in a raid | none |
| Vindicators opening doors, witches healing raiders, ravagers keeping goals under a raider | none |
| Drinking an ominous bottle gives bad omen of its level | none |
| Patrol captain killed outside a raid drops an ominous bottle | none |
| Patrol captains and patrols marching, holding ground | `patrol`, `leaders` |
| Hero of the village gifts thrown by villagers | `hero-gifts` |
| Hero of the village trade discount | `hero-discount`, `villager-hero` |

### Statistics (first audit: done)

| Behaviour | Sessions |
|---|---|
| Stats saved to `stats/<uuid>.json` and compared | every config with the bot, e.g. `dig`, `crafts`, `items` |
| Stats loaded from a saved file | `nightmares`, `nightmares-normal` |
| custom: walk/sprint/swim/fall/climb distances and jumps | `swim`, `fall`, `lifted`, `glide` |
| custom: damage dealt, taken, blocked, resisted, absorbed | `zombie`, `attack`, `shields`, `undying` |
| custom: interactions with blocks, talked/traded with villagers, bell rung | `furnace-menu`, `beacon_menu`, `villager`, `bell` |
| custom: deaths, mob kills, player kills, leave_game | `death`, `attack`, `duel`, `scores` |
| custom: sleep_in_bed and time_since_rest reset | `select` |
| custom: animals_bred, enchant_item, raid_trigger | `feed`, `enchanting`, `raid` |
| custom: fish_caught (fishing loot reeled in) | none |
| custom timers (play_time, time_since_death, sneak_time, total_world_time) | every config (partly: only that both save them, counts not compared) |
| mined | `dig`, `dig_drops` |
| crafted | `crafts`, `stonecutter`, `smithing` |
| used (items used, blocks placed) | `place`, `eaten`, `use-items` |
| broken (tool or armour breaking) | `magma` |
| picked_up | `items_saved`, `rewards`, `orbs` |
| dropped | `items` |
| killed | `attack`, `enchant` |
| killed_by | `zombie` |
| Stats menu: client asks, server sends `award_stats` | none |
| Old stats files upgraded on load | none |

### Player survival basics (first audit: done)

| Behaviour | Sessions |
|---|---|
| Exhaustion from sprinting and swimming draining saturation then food | `swim` |
| Exhaustion from jumping | `fall`, `lifted` |
| Exhaustion from attacking and being hurt | `fall` (partly: one critical hit), `zombie` (partly: not compared) |
| Exhaustion from mining | `dig` (partly: exhaustion not compared) |
| Hunger effect exhaustion | `dosed` |
| Natural regeneration from food, slow and saturated-fast | `buried`, `fall` (partly) |
| `natural_regeneration` off | none |
| Starvation on hard, to death | `choke` |
| Starvation on easy and normal stopping at 10 and 1 health | none |
| Peaceful healing and food refill | `death_peaceful` |
| Air running out and drowning hurts | `choke`, `drown`, `seeded` |
| Air refilled on surfacing | `swim` |
| Respiration, water breathing, conduit power | `conduit` (partly) |
| Fall damage, honey and water landings | `fall` |
| Feather falling and protection on falls | `fall-armored` |
| Fall damage onto hay, slime, beds, powder snow; `fall_damage` off | none |
| Suffocation in walls, players and mobs | `buried`, `walls`, `split` |
| Entity cramming | `cram` |
| Void damage below the world for a player | none (`jockeys` covers mobs falling out) |
| Mobs burning in fire, soul fire, lava; put out by water | `burning`, `stepped` |
| Player in lava or fire blocks | none |
| Player set on fire by mobs and fire aspect | `zombie-fire`, `duel-thorns`, `blazes` |
| Magma hot floor, frost walker immunity | `magma`, `magma-frost`, `magma-fireproof` |
| Undead burning in sunlight, helmets worn | `daylight`, `skeleton-sun` |
| Freezing in powder snow, leather immunity, freeze damage | `powder`, `freezing` |
| Berry bush and wither rose contact damage | `bushes` |
| XP orbs: following, pickup one a touch, merging, mending | `orbs`, `xp-bottles` |
| XP levels gained and spent | `rewards`, `enchanting`, `anvil` |
| XP from kills, smelting, trading | `enchant`, `furnaces`, `villager` |
| Death drops inventory and XP, vanishing curse | `death` |
| Death messages | `death`, `zombie`, `duel` |
| keepInventory on death | none |
| Respawn at the world spawn with full health, `LastDeathLocation` | `death`, `duel` |
| Respawn search with the default spawn radius | none |
| Hardcore death to spectator | `hardcore` |
| `immediate_respawn`, `show_death_messages` off in effect | none |

### Sleeping and beds (first audit: done)

| Behaviour | Sessions |
|---|---|
| Bed refused by day, obstructed, too far | `select` |
| Bed refused with monsters near | `select` |
| Sleeping, leaving the bed, sleep timer | `select` |
| Sleeping-players message and night skipped once all non-spectators sleep | `select` (partly: default 100%) |
| `players_sleeping_percentage` below 100 | none |
| Night skip clears the weather | none |
| Bed sets the respawn point; respawn at the bed, obstructed bed message | `select` |
| `/spawnpoint`, `/setworldspawn` | `select`, `world-commands` |
| Straw beds | `select` |
| Player woken by damage | none |
| Bed explodes in the Nether or End | none |
| Respawn anchor charged, explodes outside the Nether | `blasts`, `dispensers` |
| Respawn anchor sets spawn in the Nether, respawn uses a charge | none |
| Phantoms spawned by time since rest | `nightmares`, `nightmares-normal` |
| Villagers sleep in beds, saved asleep, woken when hurt | `sleep`, `asleep`, `sleep-hurt` |

### Weather and time (first audit: done)

| Behaviour | Sessions |
|---|---|
| `/weather clear/rain/thunder` with durations | `select`, `channeling` |
| Rain and thunder levels fading in | `channeling` |
| Natural weather cycle: rain and thunder starting and stopping by themselves | `weather-cycle` |
| `advance_weather` off | none |
| Natural lightning in thunderstorms, rods attracting it | `thunder` |
| Skeleton trap from natural lightning | none |
| Skeleton trap sprung by a player | `skeleton-trap` |
| Lightning effects: fire, rods, copper scraped, creeper charged, pig/villager/mooshroom converted | `lightning` |
| Channeling tridents calling lightning | `channeling` |
| Snow layers and ice forming in rain in cold biomes | `snow-ice` |
| Cauldrons filling in rain and snow | none |
| Rain putting out fire and burning mobs, stopping sun burn | none |
| `/time` set, add, query, pause, resume, rate, timelines, other dimensions' clocks | `select` |
| `advance_time` off and on | `gamerules` |
| Day cycle, `set_time` packets, daylight sensors at dusk | `tickers`, every config |
| Villagers' day schedule: bed at night, up at day | `sleep`, `homeless` |

### World border (first audit: done)

| Behaviour | Sessions |
|---|---|
| `/worldborder set/add/center/damage/warning/get` | `world-commands` |
| Border lerp over time and its packets | `world-commands` |
| Border saved and loaded, sent on join | `arrow-border`, `hook-border` |
| Projectiles bouncing off the border | `arrow-border`, `hook-border` |
| Player outside the border hurt (amount, buffer) | `border-hurt` |
| Block placing, breaking and use outside the border refused | `border-hurt` (partly: placing) |
| Teleports, pearls, chorus fruit kept inside the border | none |
| Players colliding with the border and pushed in as it shrinks | none |
| Mob paths stopping at the border | `border-paths` |
| Small fireball hitting the border | none |

### Fluids (first audit: done)

| Behaviour | Sessions |
|---|---|
| Water flowing from a source and spreading | `water_blocks`, `bucket-use`, `crystals` |
| Flowing water, look passing through it | `water-placing` |
| Water source re-forming between sources | `water-placing` (partly), `fluid-mixing` |
| Lava flowing, slower and shorter in the Overworld | `fluid-mixing` (partly: a short flow) |
| Lava flowing in the Nether | none |
| Lava and water making cobblestone, stone, obsidian | `fluid-mixing` |
| Basalt from lava over soul soil by blue ice | `fluid-mixing` |
| Water evaporating in the Nether | `nether-water`, `compute-env` |
| Buckets taking and placing water, lava, powder snow | `bucket-use`, `dispensers` |
| Waterlogging slabs, waterlogged blocks' fluid | `bucket-use`, `honey-smoke` |
| Fluid ticks saved and run after load | `water_blocks` |
| Flowing water pushing entities and items | none |
| Bubble columns up and down | `bubbles` |
| Swimming pose and sprint-swimming | `swim` |
| Sponges absorbing water | `water_blocks`, `sponge-kelp` |
| Frosted ice from frost walker, melting | `frost`, `water_blocks` |
| Dripstone dripping water and lava into cauldrons | `growth` |
| Items and minecarts burning in lava | `cart-spill`, `cauldrons` |

### Fire (first audit: done)

| Behaviour | Sessions |
|---|---|
| Fire lit by flint and steel, fire charges, dispensers | `block-tools`, `dispensers` |
| Fire ageing and burning out on non-flammable ground | `blasts`, `lightning` |
| Fire spreading to and burning away flammable blocks | `fire-spread` |
| `fire_spread_radius_around_player` game rule | none |
| Infiniburn fire on netherrack and soul blocks | `fire-spread` |
| Lava igniting nearby flammables on random ticks | none |
| Lightning starting fires | `lightning` |
| Blaze and ghast fireballs setting fire | `blazes`, `ghasts` |
| Entities burning and hurt; soul fire | `burning`, `stand-hits`, `stepped` |
| Fire aspect, flame and burning arrows lighting entities | `enchant`, `duel-thorns`, `ender-arrows`, `arrow-blocks` |
| Burning mobs' drops cooked | `enchant`, `burning` |
| Fire protection shortening burning | none |
| Campfires hurting what stands on them, cooking, lit and put out | `burning`, `campfire-cook`, `douse`, `arrow-blocks` |
| Water putting out fire, candles, campfires and burning mobs | `douse`, `burning`, `cauldrons` |
| Fire lighting a nether portal | `select`, `portal-piglins` |
| Fire beside a beehive letting bees out | `hive-fire` |
| TNT lit by burning arrows | `tnt` |

### Explosions (first audit: done)

| Behaviour | Sessions |
|---|---|
| TNT primed by redstone, exploding after its fuse, breaking blocks | `tnt` |
| TNT chains on short random fuses | `tnt` |
| Explosion drops, decayed by radius except TNT's | `crystals`, `tnt` |
| Knockback on entities and creative players | `blasts`, `crystals` |
| Explosion damage to survival players, armour and blast protection | `wither-skulls` (partly: skull blasts, no blast protection) |
| Explosion damage to mobs | `blasts` (partly) |
| Blocks kept by water and resistance | `blasts`, `crystals` |
| Fire from explosions | `blasts`, `ghasts` |
| Ignited creepers, charged radius, lingering cloud, silent | `blasts` |
| Creeper swelling and exploding by a player | none |
| Wind charges bursting, knockback, triggering blocks | `blasts`, `wind-deflect`, `wind-redirect`, `mob-burst` |
| End crystal explosions | `crystals` |
| Respawn anchor exploding outside the Nether | `blasts` |
| Beds exploding in the Nether or End | none |
| Wither spawn explosion and wither skulls | `wither`, `wither-skulls` |
| Ghast fireballs | `ghasts`, `ghast-reflect` |
| TNT minecart explosions | `tnt-minecarts` |
| Firework rocket explosions | `rocket-bursts` |
| Sulfur cubes holding TNT | `sulfur-fuse` |
| `mob_griefing` off keeping blocks | `wither` |
| `tnt_explodes` off | none |
| Explosions destroying items, orbs, armour stands, item frames, paintings | none |
| Where an explosion last hit the player, saved | `blasts` |

### Light (first audit: done)

| Behaviour | Sessions |
|---|---|
| Saved chunks' light sent, lit with neighbours | `saved`, `terrain` |
| Light updates as blocks are placed and broken | `place`, `dig`, `place-creative`, `select` |
| Sky light under leaves and stone, daylight detectors | `tickers` |
| Light changing with block state (lamps, redstone ore) | `redstone`, `sources`, `stepped` |
| Large light changes from craters | `crystals` |
| Light in newly generated chunks | `locate`, `eye-throws` |
| Monster spawning by light level | `night`, `fortress-spawns`, `spawners` |
| Crops needing light | `crops`, `growth` |
| Undead burning only in sky light | `daylight`, `skeleton-sun` |
| Sky light attribute and light blocks | `compute-env`, `pick-data` |
| Ice and snow melting by block light | none |

### Random ticks and growth (first audit: done)

| Behaviour | Sessions |
|---|---|
| `random_tick_speed` set and queried | `gamerules`, `growth`, `farmland-dry` |
| Random ticks picked per section in ticking chunks | `terrain`, `crops` |
| Crops growing, farmland wetting and drying | `crops`, `growth`, `farmland-dry` |
| Saplings, stems, cactus, kelp, vines, bamboo, chorus growing | `growth`, `stem-fruit`, `nether-vines` |
| Turtle eggs hatching, portal blocks spawning zombified piglins | `turtle-eggs`, `portal-piglins` |
| Grass spreading to dirt and dying under blocks | `terrain` (partly), `snowy-soils` (partly: mycelium) |
| Ice melting by light | none |
| Copper blocks oxidizing | none |
| Leaves decaying | `leaves-decay`, `leaf-kinds` |
| Snow and ice forming from precipitation ticks | `snow-ice` |

### Villages (first audit: done)

| Behaviour | Sessions |
|---|---|
| Beds claimed as homes | `villagers`, `sleep`, `village-cats`, `raid` |
| Job sites taken, lost and given up | `professions`, `yield`, `work`, `compost` |
| Bells as meeting points, ringing makes villagers hide | `bell`, `meet`, `tag` |
| Homeless villagers seeking beds | `homeless` |
| Villagers breeding with beds free | `breed` |
| Village siege at midnight | `siege` |
| Iron golem summoned by panicking villagers | `golem-call` |
| Iron golem summoned by villagers gossiping at the meeting point | none |
| Gossip: hits, trades, cures, murder witnesses, spreading | `villager`, `hearsay`, `witnesses`, `cure`, `anvil-witnesses` |
| Reputation changing trade prices | `villager`, `cure` |
| Cats spawning in villages | `village-cats` |
| Zombies walking through villages, villagers panicking | `village-zombie`, `villager-panic` |
| POIs saved and found again | `locate-saved`, `locate` |

### Natural spawning (first audit: done)

| Behaviour | Sessions |
|---|---|
| Creatures spawning every 400 ticks, packs and biome variants | `farm`, `plains`, `pack`, `mooshrooms` |
| Monsters spawning each tick at night, finalized by local difficulty | `night`, `night_hard` |
| Mob caps per category | `night`, `farm` (partly: caps not reached on purpose) |
| Structure spawns (fortress) | `fortress-spawns` |
| Structure spawns elsewhere (witch huts, monuments, outposts) | none |
| Slime chunks | `night` |
| Water creatures, ambient bats, underground water creatures | none |
| Frogs, camels, axolotls by natural spawning | none |
| Spawning as chunks generate | `chunk-spawns` |
| Random despawn of idle mobs | `zpiglins` |
| Instant despawn past 128 blocks, persistence by name tag or pickup | none |
| Peaceful: no monsters, hostile mobs removed | none |
| `spawn_mobs`, `spawn_monsters` rules | `nightmares`, `siege`, `village-cats` |
| Phantom spawner | `nightmares`, `nightmares-normal` |
| Patrol spawner | none |
| Wandering trader spawner | none |
| Zombie reinforcements | `reinforcements`, `zombie-reinforce` |
