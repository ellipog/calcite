# Systems, server and protocol: what Calcite lacks against vanilla 26.3

Checked against `oracle/decompiled/26.3/net/minecraft/` and Calcite's `src/` at 0061b505. Line numbers are for that commit. The table lists only what is missing or partial. These were checked and are left out because they are done: every other serverbound handler in play, configuration, login and status; difficulty and its lock; weather and the clocks; sleeping through the night; the world border and its damage; the scoreboard (objectives, criteria, teams, 19 display slots, number formats); boss bars; the phantom, patrol, cat, siege and wandering trader spawners; the raid cycle; the dragon fight's scan, respawn and gateways; respawn anchors and beds; the end credits; spectator camera and teleport; whitelist, ops, bans and the usercache; signed chat and chat types; server links, transfer, code of conduct and the configuration resource pack; saved data types; player data keys; stats; and all 58 advancement triggers.

| vanilla thing (class) | what Calcite lacks | where in Calcite (file:line, or "none") | rough size |
| --- | --- | --- | --- |
| **Protocol: serverbound packets** | | | |
| **Protocol: clientbound packets never sent** | | | |
| **Login, status and the player list** | | | |
| **server.properties** | | | |
| **Chat** | | | |
| **Server lifecycle** | | | |
| **Game rules** | | | |
| **Advancements** | | | |
| Trigger conditions through `LootItemCondition` (inventory_changed, item_used_on_block, location, bee_nest_destroyed, item_durability_changed, entity-and-item, killed_by_arrow, damage, brewed_potion, enchanted_item) | Any condition the predicate evaluator can't test is reported, and the criterion doesn't fire for it. How much is missing depends on the predicate. | src/server/network.calx:10680, 10712, 10773, 10813, 10930, 11394, 11427, 11498, 11760, 12613, 13390 | s |
