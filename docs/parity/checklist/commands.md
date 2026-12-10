# Commands

[Checklist](../checklist.md)

| Command | Sessions | coverage.md | Calcite | Differs | Seen |
|---|---|---|---|---|---|
| `advancement grant <targets> everything` | none | yes | 68 | L | M |
| `advancement grant <targets> from <advancement>` | `world-commands` | yes | 7796 | L | M |
| `advancement grant <targets> only <advancement>` | `world-commands`, `loot-tag-gone`, `cal1446-pair` +3 | yes | 1494 | L | M |
| `advancement grant <targets> only <advancement> <criterion>` | `world-commands` | yes | 1494 | L | M |
| `advancement grant <targets> through <advancement>` | `world-commands` | yes | 992 | L | M |
| `advancement grant <targets> until <advancement>` | none | no | 280 | L | M |
| `advancement revoke <targets> everything` | `world-commands`, `cal1439-world`, `cal1439-pair` +17 | yes | 68 | L | M |
| `advancement revoke <targets> from <advancement>` | none | yes | 7796 | L | M |
| `advancement revoke <targets> only <advancement>` | `crafter-heard`, `cal1446-world`, `cal1446-pair` +6 | yes | 1494 | L | M |
| `advancement revoke <targets> only <advancement> <criterion>` | `world-commands` | yes | 1494 | L | M |
| `advancement revoke <targets> through <advancement>` | `suggest-registries` | yes | 992 | L | M |
| `advancement revoke <targets> until <advancement>` | `world-commands` | no | 280 | L | M |
| `attribute <target> <attribute> base get` | `old-player` | yes | 1131 | L | M |
| `attribute <target> <attribute> base get <scale>` | `world-commands` | yes | 1131 | L | M |
| `attribute <target> <attribute> base reset` | `world-commands`, `drop-strength`, `cal1459-movement` | yes | 162 | L | M |
| `attribute <target> <attribute> base set <value>` | `mob-waypoints`, `warden-look`, `shulker-scale` +12 | yes | 3171 | L | M |
| `attribute <target> <attribute> get` | `world-commands`, `cal1444-movement`, `old-player` +1 | yes | 1131 | L | M |
| `attribute <target> <attribute> get <scale>` | none | yes | 1131 | L | M |
| `attribute <target> <attribute> modifier add <id> <value> add_multiplied_base` | none | no | 12 | L | M |
| `attribute <target> <attribute> modifier add <id> <value> add_multiplied_total` | none | no | 11 | L | M |
| `attribute <target> <attribute> modifier add <id> <value> add_value` | `world-commands` | no | 13 | L | M |
| `attribute <target> <attribute> modifier remove <id>` | `world-commands`, `player-absorption-max` | yes | 1802 | L | M |
| `attribute <target> <attribute> modifier value get <id>` | `world-commands` | yes | 1131 | L | M |
| `attribute <target> <attribute> modifier value get <id> <scale>` | `world-commands` | yes | 1131 | L | M |
| `ban <targets>` | `world-commands` | yes | 99 | L | M |
| `ban <targets> <reason>` | `world-commands` | yes | 99 | L | M |
| `ban-ip <target>` | `world-commands` | no | 0 | H | M |
| `ban-ip <target> <reason>` | `world-commands` | no | 0 | H | M |
| `banlist` | `world-commands` | yes | 40 | L | M |
| `banlist ips` | `world-commands`, `list-reads` | yes | 28 | L | M |
| `banlist players` | `world-commands`, `list-reads` | yes | 2928 | L | M |
| `bossbar add <id> <name>` | `bossbar-styles`, `select`, `select-mate` +3 | yes | 3249 | L | M |
| `bossbar get <id> max` | `bossbar-partial`, `bossbars`, `bossbars-mate` | yes | 2173 | L | M |
| `bossbar get <id> players` | `bossbar-partial`, `bossbars`, `bossbars-mate` | yes | 2928 | L | M |
| `bossbar get <id> value` | `bossbar-partial`, `bossbars`, `bossbars-mate` | yes | 6861 | L | M |
| `bossbar get <id> visible` | `bossbar-partial`, `bossbars`, `bossbars-mate` | no | 168 | L | M |
| `bossbar list` | `select`, `select-mate`, `bossbar-partial` +2 | yes | 5337 | L | M |
| `bossbar remove <id>` | `bossbar-styles`, `select`, `select-mate` +2 | yes | 1802 | L | M |
| `bossbar set <id> color blue` | none | yes | 81 | L | M |
| `bossbar set <id> color green` | none | no | 63 | L | M |
| `bossbar set <id> color pink` | none | yes | 17 | L | M |
| `bossbar set <id> color purple` | `bossbars`, `bossbars-mate` | no | 15 | L | M |
| `bossbar set <id> color red` | none | yes | 163 | L | M |
| `bossbar set <id> color white` | none | yes | 123 | L | M |
| `bossbar set <id> color yellow` | none | no | 38 | L | M |
| `bossbar set <id> max <max>` | `bossbars`, `bossbars-mate` | yes | 2173 | L | M |
| `bossbar set <id> name <name>` | `select`, `select-mate`, `chat-8` +2 | yes | 9174 | L | M |
| `bossbar set <id> players` | `bossbars`, `bossbars-mate` | yes | 2928 | L | M |
| `bossbar set <id> players <targets>` | `bossbar-styles`, `chat-8`, `bossbar-partial` +2 | yes | 2928 | L | M |
| `bossbar set <id> style notched_10` | `bossbar-styles` | no | 2 | M | M |
| `bossbar set <id> style notched_12` | `bossbar-styles` | no | 2 | M | M |
| `bossbar set <id> style notched_20` | `bossbar-styles` | no | 2 | M | M |
| `bossbar set <id> style notched_6` | `bossbar-styles`, `bossbars`, `bossbars-mate` | no | 2 | M | M |
| `bossbar set <id> style progress` | `bossbar-styles` | yes | 346 | L | M |
| `bossbar set <id> value <value>` | `bossbar-styles`, `bossbars`, `bossbars-mate` | yes | 6861 | L | M |
| `bossbar set <id> visible <visible>` | `bossbar-partial`, `bossbars`, `bossbars-mate` | no | 168 | L | M |
| `clear` | `clear` | yes | 856 | L | M |
| `clear <targets>` | `adventure-checks`, `bundle-strict`, `bundle-containers` +81 | yes | 856 | L | M |
| `clear <targets> <item>` | `clear` | yes | 856 | L | M |
| `clear <targets> <item> <maxCount>` | `tadpoles`, `axolotl-breed`, `allays` +2 | yes | 856 | L | M |
| `clone <begin> <end> <destination>` | `block-paths`, `command-held`, `preset-debug` +2 | yes | 28 | L | M |
| `clone <begin> <end> <destination> filtered <filter>` | `world-commands`, `fill-loads` | yes | 141 | L | M |
| `clone <begin> <end> <destination> filtered <filter> force` | none | yes | 131 | L | M |
| `clone <begin> <end> <destination> filtered <filter> move` | none | yes | 621 | L | M |
| `clone <begin> <end> <destination> filtered <filter> normal` | none | yes | 171 | L | M |
| `clone <begin> <end> <destination> masked` | `fill-loads` | yes | 52 | L | M |
| `clone <begin> <end> <destination> masked force` | none | yes | 131 | L | M |
| `clone <begin> <end> <destination> masked move` | `world-commands` | yes | 621 | L | M |
| `clone <begin> <end> <destination> masked normal` | none | yes | 171 | L | M |
| `clone <begin> <end> <destination> replace` | none | yes | 146 | L | M |
| `clone <begin> <end> <destination> replace force` | `world-commands` | yes | 131 | L | M |
| `clone <begin> <end> <destination> replace move` | none | yes | 621 | L | M |
| `clone <begin> <end> <destination> replace normal` | none | yes | 171 | L | M |
| `clone <begin> <end> <destination> strict` | none | yes | 100 | L | M |
| `clone <begin> <end> <destination> strict filtered <filter>` | none | yes | 141 | L | M |
| `clone <begin> <end> <destination> strict filtered <filter> force` | none | yes | 131 | L | M |
| `clone <begin> <end> <destination> strict filtered <filter> move` | none | yes | 621 | L | M |
| `clone <begin> <end> <destination> strict filtered <filter> normal` | none | yes | 171 | L | M |
| `clone <begin> <end> <destination> strict masked` | none | yes | 52 | L | M |
| `clone <begin> <end> <destination> strict masked force` | none | yes | 131 | L | M |
| `clone <begin> <end> <destination> strict masked move` | none | yes | 621 | L | M |
| `clone <begin> <end> <destination> strict masked normal` | none | yes | 171 | L | M |
| `clone <begin> <end> <destination> strict replace` | none | yes | 146 | L | M |
| `clone <begin> <end> <destination> strict replace force` | none | yes | 131 | L | M |
| `clone <begin> <end> <destination> strict replace move` | none | yes | 621 | L | M |
| `clone <begin> <end> <destination> strict replace normal` | none | yes | 171 | L | M |
| `clone <begin> <end> to <targetDimension> <destination>` | none | yes | 11387 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> filtered <filter>` | none | yes | 141 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> filtered <filter> force` | none | yes | 131 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> filtered <filter> move` | none | yes | 621 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> filtered <filter> normal` | none | yes | 171 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> masked` | none | yes | 52 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> masked force` | none | yes | 131 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> masked move` | none | yes | 621 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> masked normal` | none | yes | 171 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> replace` | none | yes | 146 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> replace force` | none | yes | 131 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> replace move` | none | yes | 621 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> replace normal` | none | yes | 171 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict` | none | yes | 100 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict filtered <filter>` | none | yes | 141 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict filtered <filter> force` | none | yes | 131 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict filtered <filter> move` | none | yes | 621 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict filtered <filter> normal` | none | yes | 171 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict masked` | none | yes | 52 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict masked force` | none | yes | 131 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict masked move` | none | yes | 621 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict masked normal` | none | yes | 171 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict replace` | none | yes | 146 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict replace force` | none | yes | 131 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict replace move` | none | yes | 621 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict replace normal` | none | yes | 171 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination>` | `world-commands` | yes | 7796 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> filtered <filter>` | none | yes | 141 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> filtered <filter> force` | none | yes | 131 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> filtered <filter> move` | none | yes | 621 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> filtered <filter> normal` | none | yes | 171 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> masked` | none | yes | 52 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> masked force` | none | yes | 131 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> masked move` | none | yes | 621 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> masked normal` | none | yes | 171 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> replace` | none | yes | 146 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> replace force` | none | yes | 131 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> replace move` | none | yes | 621 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> replace normal` | none | yes | 171 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict` | none | yes | 100 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict filtered <filter>` | none | yes | 141 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict filtered <filter> force` | none | yes | 131 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict filtered <filter> move` | none | yes | 621 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict filtered <filter> normal` | none | yes | 171 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict masked` | none | yes | 52 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict masked force` | none | yes | 131 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict masked move` | none | yes | 621 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict masked normal` | none | yes | 171 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict replace` | none | yes | 146 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict replace force` | none | yes | 131 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict replace move` | none | yes | 621 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict replace normal` | none | yes | 171 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination>` | none | yes | 11387 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> filtered <filter>` | none | yes | 141 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> filtered <filter> force` | none | yes | 131 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> filtered <filter> move` | none | yes | 621 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> filtered <filter> normal` | none | yes | 171 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> masked` | none | yes | 52 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> masked force` | none | yes | 131 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> masked move` | none | yes | 621 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> masked normal` | none | yes | 171 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> replace` | none | yes | 146 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> replace force` | none | yes | 131 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> replace move` | none | yes | 621 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> replace normal` | none | yes | 171 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict` | none | yes | 100 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict filtered <filter>` | none | yes | 141 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict filtered <filter> force` | none | yes | 131 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict filtered <filter> move` | none | yes | 621 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict filtered <filter> normal` | none | yes | 171 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict masked` | none | yes | 52 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict masked force` | none | yes | 131 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict masked move` | none | yes | 621 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict masked normal` | none | yes | 171 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict replace` | none | yes | 146 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict replace force` | none | yes | 131 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict replace move` | none | yes | 621 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict replace normal` | none | yes | 171 | L | M |
| `compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `compute block <computePos> float <provider> <scale>` | `world-commands` | yes | 610 | L | M |
| `compute block <computePos> integer <provider>` | `compute-env`, `world-commands` | no | 108 | L | M |
| `compute default float <provider>` | `compute-env`, `world-commands` | yes | 610 | L | M |
| `compute default float <provider> <scale>` | `compute-env`, `world-commands` | yes | 610 | L | M |
| `compute default integer <provider>` | `compute-env`, `world-commands` | no | 108 | L | M |
| `compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `compute entity <computeTarget> float <provider> <scale>` | none | yes | 610 | L | M |
| `compute entity <computeTarget> integer <provider>` | `world-commands` | no | 108 | L | M |
| `damage <target> <amount>` | `hoglin-kill`, `skeleton-horse-hurt`, `tick-order` +13 | yes | 1397 | L | M |
| `damage <target> <amount> <damageType>` | `raid-hurt`, `pack-enchantments`, `death-gone` +65 | yes | 1397 | L | M |
| `damage <target> <amount> <damageType> at <location>` | `entity-damage`, `shields`, `shield-breaks` | yes | 15180 | L | M |
| `damage <target> <amount> <damageType> by <entity>` | `chest-vehicle-anger`, `raid-celebrate`, `raid-victory` +81 | yes | 8624 | L | M |
| `damage <target> <amount> <damageType> by <entity> from <cause>` | `entity-damage`, `guardian-spiked`, `creaking-dealt` | yes | 7796 | L | M |
| `data get block <target>` | `spawners`, `spawner-eggs`, `spawner-rules` +92 | yes | 9154 | L | M |
| `data get block <target> <path>` | `spawner-kinds`, `spawner-eggs`, `trial-spawners` +144 | yes | 9154 | L | M |
| `data get block <target> <path> <scale>` | `select`, `select-mate` | yes | 9154 | L | M |
| `data get entity <target>` | `hopper-cart-menu`, `furnace-cart-numbers`, `end-portal-riders` +49 | yes | 5258 | L | M |
| `data get entity <target> <path>` | `raid-patrolling`, `hook-pickup`, `hopper-cart-menu` +501 | yes | 5258 | L | M |
| `data get entity <target> <path> <scale>` | `select`, `select-mate` | yes | 5258 | L | M |
| `data get storage <target>` | `select`, `select-mate`, `data-compute` | yes | 594 | L | M |
| `data get storage <target> <path>` | `dragon-part-commands`, `dragon-part-ride`, `select` +1 | yes | 594 | L | M |
| `data get storage <target> <path> <scale>` | `select`, `select-mate` | yes | 594 | L | M |
| `data merge block <target> <nbt>` | `trial-dispensing`, `adventure-checks`, `lectern-take` +12 | yes | 9154 | L | M |
| `data merge entity <target> <nbt>` | `gossip-throw`, `raid`, `raid-wave` +78 | yes | 5258 | L | M |
| `data merge storage <target> <nbt>` | `select`, `select-mate` | yes | 594 | L | M |
| `data modify block <target> <targetPath> append compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> append compute block <computePos> integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> append compute default float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> append compute default integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> append compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> append compute entity <computeTarget> integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> append from block <source>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> append from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> append from entity <source>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> append from entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> append from storage <source>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> append from storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> append string block <source>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> append string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> append string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> append string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> append string entity <source>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> append string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> append string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> append string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> append string storage <source>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> append string storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> append string storage <source> <sourcePath> <start>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> append string storage <source> <sourcePath> <start> <end>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> append value <value>` | `world-commands` | yes | 6861 | L | M |
| `data modify block <target> <targetPath> insert <index> compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> insert <index> compute block <computePos> integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> insert <index> compute default float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> insert <index> compute default integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> insert <index> compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> insert <index> compute entity <computeTarget> integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> insert <index> from block <source>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> insert <index> from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> insert <index> from entity <source>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> insert <index> from entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> insert <index> from storage <source>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> insert <index> from storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> insert <index> string block <source>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> insert <index> string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> insert <index> string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> insert <index> string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> insert <index> string entity <source>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> insert <index> string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> insert <index> string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> insert <index> string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> insert <index> string storage <source>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> insert <index> string storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> insert <index> string storage <source> <sourcePath> <start>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> insert <index> string storage <source> <sourcePath> <start> <end>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> insert <index> value <value>` | none | yes | 6861 | L | M |
| `data modify block <target> <targetPath> merge compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> merge compute block <computePos> integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> merge compute default float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> merge compute default integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> merge compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> merge compute entity <computeTarget> integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> merge from block <source>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> merge from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> merge from entity <source>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> merge from entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> merge from storage <source>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> merge from storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> merge string block <source>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> merge string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> merge string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> merge string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> merge string entity <source>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> merge string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> merge string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> merge string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> merge string storage <source>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> merge string storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> merge string storage <source> <sourcePath> <start>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> merge string storage <source> <sourcePath> <start> <end>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> merge value <value>` | none | yes | 6861 | L | M |
| `data modify block <target> <targetPath> prepend compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> prepend compute block <computePos> integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> prepend compute default float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> prepend compute default integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> prepend compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> prepend compute entity <computeTarget> integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> prepend from block <source>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> prepend from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> prepend from entity <source>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> prepend from entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> prepend from storage <source>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> prepend from storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> prepend string block <source>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> prepend string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> prepend string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> prepend string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> prepend string entity <source>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> prepend string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> prepend string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> prepend string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> prepend string storage <source>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> prepend string storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> prepend string storage <source> <sourcePath> <start>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> prepend string storage <source> <sourcePath> <start> <end>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> prepend value <value>` | none | yes | 6861 | L | M |
| `data modify block <target> <targetPath> set compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> set compute block <computePos> integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> set compute default float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> set compute default integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> set compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify block <target> <targetPath> set compute entity <computeTarget> integer <provider>` | none | no | 108 | L | M |
| `data modify block <target> <targetPath> set from block <source>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> set from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> set from entity <source>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> set from entity <source> <sourcePath>` | `cal1476-combat-animals` | yes | 5258 | L | M |
| `data modify block <target> <targetPath> set from storage <source>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> set from storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> set string block <source>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> set string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> set string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> set string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify block <target> <targetPath> set string entity <source>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> set string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> set string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> set string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify block <target> <targetPath> set string storage <source>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> set string storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> set string storage <source> <sourcePath> <start>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> set string storage <source> <sourcePath> <start> <end>` | none | yes | 594 | L | M |
| `data modify block <target> <targetPath> set value <value>` | `world-commands` | yes | 6861 | L | M |
| `data modify entity <target> <targetPath> append compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify entity <target> <targetPath> append compute block <computePos> integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> append compute default float <provider>` | none | yes | 610 | L | M |
| `data modify entity <target> <targetPath> append compute default integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> append compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify entity <target> <targetPath> append compute entity <computeTarget> integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> append from block <source>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> append from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> append from entity <source>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> append from entity <source> <sourcePath>` | `cal1472-mobs` | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> append from storage <source>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> append from storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> append string block <source>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> append string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> append string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> append string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> append string entity <source>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> append string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> append string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> append string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> append string storage <source>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> append string storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> append string storage <source> <sourcePath> <start>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> append string storage <source> <sourcePath> <start> <end>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> append value <value>` | `entity-data` | yes | 6861 | L | M |
| `data modify entity <target> <targetPath> insert <index> compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify entity <target> <targetPath> insert <index> compute block <computePos> integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> insert <index> compute default float <provider>` | none | yes | 610 | L | M |
| `data modify entity <target> <targetPath> insert <index> compute default integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> insert <index> compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify entity <target> <targetPath> insert <index> compute entity <computeTarget> integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> insert <index> from block <source>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> insert <index> from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> insert <index> from entity <source>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> insert <index> from entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> insert <index> from storage <source>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> insert <index> from storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> insert <index> string block <source>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> insert <index> string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> insert <index> string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> insert <index> string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> insert <index> string entity <source>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> insert <index> string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> insert <index> string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> insert <index> string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> insert <index> string storage <source>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> insert <index> string storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> insert <index> string storage <source> <sourcePath> <start>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> insert <index> string storage <source> <sourcePath> <start> <end>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> insert <index> value <value>` | none | yes | 6861 | L | M |
| `data modify entity <target> <targetPath> merge compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify entity <target> <targetPath> merge compute block <computePos> integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> merge compute default float <provider>` | none | yes | 610 | L | M |
| `data modify entity <target> <targetPath> merge compute default integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> merge compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify entity <target> <targetPath> merge compute entity <computeTarget> integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> merge from block <source>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> merge from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> merge from entity <source>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> merge from entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> merge from storage <source>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> merge from storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> merge string block <source>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> merge string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> merge string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> merge string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> merge string entity <source>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> merge string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> merge string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> merge string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> merge string storage <source>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> merge string storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> merge string storage <source> <sourcePath> <start>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> merge string storage <source> <sourcePath> <start> <end>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> merge value <value>` | none | yes | 6861 | L | M |
| `data modify entity <target> <targetPath> prepend compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify entity <target> <targetPath> prepend compute block <computePos> integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> prepend compute default float <provider>` | none | yes | 610 | L | M |
| `data modify entity <target> <targetPath> prepend compute default integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> prepend compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify entity <target> <targetPath> prepend compute entity <computeTarget> integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> prepend from block <source>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> prepend from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> prepend from entity <source>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> prepend from entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> prepend from storage <source>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> prepend from storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> prepend string block <source>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> prepend string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> prepend string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> prepend string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> prepend string entity <source>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> prepend string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> prepend string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> prepend string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> prepend string storage <source>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> prepend string storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> prepend string storage <source> <sourcePath> <start>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> prepend string storage <source> <sourcePath> <start> <end>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> prepend value <value>` | none | yes | 6861 | L | M |
| `data modify entity <target> <targetPath> set compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify entity <target> <targetPath> set compute block <computePos> integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> set compute default float <provider>` | `data-compute` | yes | 610 | L | M |
| `data modify entity <target> <targetPath> set compute default integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> set compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify entity <target> <targetPath> set compute entity <computeTarget> integer <provider>` | none | no | 108 | L | M |
| `data modify entity <target> <targetPath> set from block <source>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> set from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> set from entity <source>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> set from entity <source> <sourcePath>` | `glide-boost`, `lent-sources`, `end-pearl` +27 | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> set from storage <source>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> set from storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> set string block <source>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> set string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> set string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> set string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify entity <target> <targetPath> set string entity <source>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> set string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> set string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> set string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify entity <target> <targetPath> set string storage <source>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> set string storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> set string storage <source> <sourcePath> <start>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> set string storage <source> <sourcePath> <start> <end>` | none | yes | 594 | L | M |
| `data modify entity <target> <targetPath> set value <value>` | `dragon-part-commands`, `entity-data`, `cal1497-dying-mount` +1 | yes | 6861 | L | M |
| `data modify storage <target> <targetPath> append compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify storage <target> <targetPath> append compute block <computePos> integer <provider>` | none | no | 108 | L | M |
| `data modify storage <target> <targetPath> append compute default float <provider>` | none | yes | 610 | L | M |
| `data modify storage <target> <targetPath> append compute default integer <provider>` | `data-compute` | no | 108 | L | M |
| `data modify storage <target> <targetPath> append compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify storage <target> <targetPath> append compute entity <computeTarget> integer <provider>` | none | no | 108 | L | M |
| `data modify storage <target> <targetPath> append from block <source>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> append from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> append from entity <source>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> append from entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> append from storage <source>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> append from storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> append string block <source>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> append string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> append string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> append string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> append string entity <source>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> append string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> append string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> append string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> append string storage <source>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> append string storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> append string storage <source> <sourcePath> <start>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> append string storage <source> <sourcePath> <start> <end>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> append value <value>` | `select`, `select-mate` | yes | 6861 | L | M |
| `data modify storage <target> <targetPath> insert <index> compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify storage <target> <targetPath> insert <index> compute block <computePos> integer <provider>` | none | no | 108 | L | M |
| `data modify storage <target> <targetPath> insert <index> compute default float <provider>` | none | yes | 610 | L | M |
| `data modify storage <target> <targetPath> insert <index> compute default integer <provider>` | `data-compute` | no | 108 | L | M |
| `data modify storage <target> <targetPath> insert <index> compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify storage <target> <targetPath> insert <index> compute entity <computeTarget> integer <provider>` | none | no | 108 | L | M |
| `data modify storage <target> <targetPath> insert <index> from block <source>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> insert <index> from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> insert <index> from entity <source>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> insert <index> from entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> insert <index> from storage <source>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> insert <index> from storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> insert <index> string block <source>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> insert <index> string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> insert <index> string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> insert <index> string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> insert <index> string entity <source>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> insert <index> string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> insert <index> string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> insert <index> string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> insert <index> string storage <source>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> insert <index> string storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> insert <index> string storage <source> <sourcePath> <start>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> insert <index> string storage <source> <sourcePath> <start> <end>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> insert <index> value <value>` | `select`, `select-mate` | yes | 6861 | L | M |
| `data modify storage <target> <targetPath> merge compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify storage <target> <targetPath> merge compute block <computePos> integer <provider>` | none | no | 108 | L | M |
| `data modify storage <target> <targetPath> merge compute default float <provider>` | none | yes | 610 | L | M |
| `data modify storage <target> <targetPath> merge compute default integer <provider>` | `data-compute` | no | 108 | L | M |
| `data modify storage <target> <targetPath> merge compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify storage <target> <targetPath> merge compute entity <computeTarget> integer <provider>` | none | no | 108 | L | M |
| `data modify storage <target> <targetPath> merge from block <source>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> merge from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> merge from entity <source>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> merge from entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> merge from storage <source>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> merge from storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> merge string block <source>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> merge string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> merge string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> merge string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> merge string entity <source>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> merge string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> merge string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> merge string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> merge string storage <source>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> merge string storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> merge string storage <source> <sourcePath> <start>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> merge string storage <source> <sourcePath> <start> <end>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> merge value <value>` | `select`, `select-mate` | yes | 6861 | L | M |
| `data modify storage <target> <targetPath> prepend compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify storage <target> <targetPath> prepend compute block <computePos> integer <provider>` | none | no | 108 | L | M |
| `data modify storage <target> <targetPath> prepend compute default float <provider>` | none | yes | 610 | L | M |
| `data modify storage <target> <targetPath> prepend compute default integer <provider>` | none | no | 108 | L | M |
| `data modify storage <target> <targetPath> prepend compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify storage <target> <targetPath> prepend compute entity <computeTarget> integer <provider>` | none | no | 108 | L | M |
| `data modify storage <target> <targetPath> prepend from block <source>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> prepend from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> prepend from entity <source>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> prepend from entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> prepend from storage <source>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> prepend from storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> prepend string block <source>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> prepend string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> prepend string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> prepend string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> prepend string entity <source>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> prepend string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> prepend string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> prepend string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> prepend string storage <source>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> prepend string storage <source> <sourcePath>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> prepend string storage <source> <sourcePath> <start>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> prepend string storage <source> <sourcePath> <start> <end>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> prepend value <value>` | `select`, `select-mate` | yes | 6861 | L | M |
| `data modify storage <target> <targetPath> set compute block <computePos> float <provider>` | none | yes | 610 | L | M |
| `data modify storage <target> <targetPath> set compute block <computePos> integer <provider>` | `data-compute` | no | 108 | L | M |
| `data modify storage <target> <targetPath> set compute default float <provider>` | `data-compute` | yes | 610 | L | M |
| `data modify storage <target> <targetPath> set compute default integer <provider>` | `data-compute` | no | 108 | L | M |
| `data modify storage <target> <targetPath> set compute entity <computeTarget> float <provider>` | none | yes | 610 | L | M |
| `data modify storage <target> <targetPath> set compute entity <computeTarget> integer <provider>` | `data-compute` | no | 108 | L | M |
| `data modify storage <target> <targetPath> set from block <source>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> set from block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> set from entity <source>` | `dragon-part-commands` | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> set from entity <source> <sourcePath>` | `dragon-part-commands`, `dragon-part-ride` | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> set from storage <source>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> set from storage <source> <sourcePath>` | `select`, `select-mate` | yes | 594 | L | M |
| `data modify storage <target> <targetPath> set string block <source>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> set string block <source> <sourcePath>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> set string block <source> <sourcePath> <start>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> set string block <source> <sourcePath> <start> <end>` | none | yes | 9154 | L | M |
| `data modify storage <target> <targetPath> set string entity <source>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> set string entity <source> <sourcePath>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> set string entity <source> <sourcePath> <start>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> set string entity <source> <sourcePath> <start> <end>` | none | yes | 5258 | L | M |
| `data modify storage <target> <targetPath> set string storage <source>` | none | yes | 594 | L | M |
| `data modify storage <target> <targetPath> set string storage <source> <sourcePath>` | `select`, `select-mate` | yes | 594 | L | M |
| `data modify storage <target> <targetPath> set string storage <source> <sourcePath> <start>` | `select`, `select-mate` | yes | 594 | L | M |
| `data modify storage <target> <targetPath> set string storage <source> <sourcePath> <start> <end>` | `select`, `select-mate` | yes | 594 | L | M |
| `data modify storage <target> <targetPath> set value <value>` | `commands-4`, `select`, `select-mate` +5 | yes | 6861 | L | M |
| `data remove block <target> <path>` | `data-loads`, `data-loot`, `world-commands` | yes | 9154 | L | M |
| `data remove entity <target> <path>` | `entity-data`, `named-floating`, `zombie-gossip` +3 | yes | 5258 | L | M |
| `data remove storage <target> <path>` | `dragon-part-commands`, `select`, `select-mate` | yes | 594 | L | M |
| `datapack create <id> <description>` | `select`, `select-mate`, `pack-fresh` | yes | 307 | L | M |
| `datapack disable <name>` | `pack-vanilla-first`, `select`, `select-mate` +10 | yes | 27 | L | M |
| `datapack enable <name>` | `pack-vanilla-first`, `select`, `select-mate` +8 | yes | 63 | L | M |
| `datapack enable <name> after <existing>` | `select`, `select-mate` | yes | 2883 | L | M |
| `datapack enable <name> before <existing>` | `select`, `select-mate` | yes | 2742 | L | M |
| `datapack enable <name> first` | `select`, `select-mate` | yes | 3911 | L | M |
| `datapack enable <name> last` | none | yes | 2678 | L | M |
| `datapack list` | `select`, `select-mate`, `pack-fresh` | yes | 5337 | L | M |
| `datapack list available` | `select`, `select-mate`, `pack-fresh` | no | 56 | L | M |
| `datapack list enabled` | `pack-vanilla-first`, `select`, `select-mate` +2 | yes | 151 | L | M |
| `debug function <name>` | `select`, `select-mate`, `world-commands` | yes | 509 | L | M |
| `debug start` | `world-commands` | yes | 2076 | L | M |
| `debug stop` | `world-commands` | yes | 407 | L | M |
| `defaultgamemode <gamemode>` | `world-commands` | yes | 5 | L | M |
| `deop <targets>` | `world-commands`, `list-reads` | yes | 15 | L | M |
| `dialog clear <targets>` | `world-commands` | yes | 856 | L | M |
| `dialog show <targets> <dialog>` | `world-commands` | yes | 567 | L | M |
| `difficulty` | `preset-debug`, `picks`, `world-commands` +1 | yes | 442 | L | M |
| `difficulty easy` | `world-commands`, `cal1447-villagers-raids`, `cal1476-combat-animals` +2 | yes | 20 | L | M |
| `difficulty hard` | `zombie-doors`, `zombie-reinforce`, `brute-kill` +10 | yes | 174 | L | M |
| `difficulty normal` | `spawner-kinds`, `spawner-pathfinders`, `spawner-guardians` +91 | yes | 171 | L | M |
| `difficulty peaceful` | `spawner-eggs`, `dispense-more`, `polar-anger` +10 | yes | 164 | L | M |
| `effect clear` | none | yes | 856 | L | M |
| `effect clear <targets>` | `piglin-gives`, `shulker-split`, `puffer-team` +79 | yes | 856 | L | M |
| `effect clear <targets> <effect>` | `spear-unliving`, `entity-commands`, `villager-hero` +2 | yes | 856 | L | M |
| `effect give <targets> <effect>` | none | yes | 257 | L | M |
| `effect give <targets> <effect> infinite` | none | yes | 139 | L | M |
| `effect give <targets> <effect> infinite <amplifier>` | none | yes | 139 | L | M |
| `effect give <targets> <effect> infinite <amplifier> <hideParticles>` | `trial-dispensing`, `trial-spawners`, `trial-pair` +6 | yes | 139 | L | M |
| `effect give <targets> <effect> <seconds>` | `entity-commands`, `stand-effects` | yes | 257 | L | M |
| `effect give <targets> <effect> <seconds> <amplifier>` | `raid`, `raid-wave`, `raid-villagers` +38 | yes | 257 | L | M |
| `effect give <targets> <effect> <seconds> <amplifier> <hideParticles>` | `chest-vehicle-anger`, `fortune`, `creeper-heads` +160 | yes | 257 | L | M |
| `enchant <targets> <enchantment>` | `world-commands` | yes | 30 | L | M |
| `enchant <targets> <enchantment> <level>` | `world-commands` | yes | 30 | L | M |
| `execute align <axes> → execute` | `select`, `select-mate`, `bobber-steps` | yes | 5 | L | M |
| `execute anchored <anchor> → execute` | `shulker-scale`, `select`, `select-mate` +3 | yes | 7 | L | M |
| `execute as <targets> → execute` | `raid-patrolling`, `raid-celebrate`, `raid-victory` +83 | yes | 20804 | L | M |
| `execute at <targets> → execute` | `rocket-portal`, `markers`, `select` +18 | yes | 15180 | L | M |
| `execute facing entity <targets> <anchor> → execute` | `select`, `select-mate`, `hanging-eyes` | yes | 5258 | L | M |
| `execute facing <pos> → execute` | `select`, `select-mate`, `anchor-args` +1 | yes | 870 | L | M |
| `execute if biome <pos> <biome> → execute` | `preset-single-biome`, `pack-dimension`, `pack-preset` +4 | yes | 1170 | L | M |
| `execute if block <pos> <block> → execute` | `old-blend`, `piston-breaks`, `piston-carts` +100 | yes | 9154 | L | M |
| `execute if blocks <start> <end> <destination> all → execute` | `select`, `select-mate` | yes | 5553 | L | M |
| `execute if blocks <start> <end> <destination> masked → execute` | `select`, `select-mate`, `masked-blocks` +2 | yes | 52 | L | M |
| `execute if data block <source> <path> → execute` | none | yes | 9154 | L | M |
| `execute if data entity <source> <path> → execute` | none | yes | 5258 | L | M |
| `execute if data storage <source> <path> → execute` | `select`, `select-mate` | yes | 594 | L | M |
| `execute if dimension <dimension> → execute` | `select`, `select-mate` | yes | 1040 | L | M |
| `execute if entity <entities> → execute` | `spawner-pathfinders`, `pack-enchantments`, `sweep-pets` +99 | yes | 5258 | L | M |
| `execute if function <name> → execute` | `select`, `select-mate` | yes | 509 | L | M |
| `execute if items block <source> <slots> <item_predicate> → execute` | `item-loot-untouched`, `block-items`, `world-commands` +1 | yes | 9154 | L | M |
| `execute if items entity <source> <slots> <item_predicate> → execute` | `item-functions`, `rocket-unsigned`, `rocket-wire` +9 | yes | 5258 | L | M |
| `execute if loaded <pos> → execute` | `portal-stuck`, `select`, `select-mate` | yes | 873 | L | M |
| `execute if predicate <predicate> → execute` | `item-functions`, `egg-variants`, `horse-wrap` +17 | yes | 294 | L | M |
| `execute if score <target> <targetObjective> < <source> <sourceObjective> → execute` | `score-compare`, `select`, `select-mate` | yes | 199 | L | M |
| `execute if score <target> <targetObjective> <= <source> <sourceObjective> → execute` | `score-compare` | yes | 199 | L | M |
| `execute if score <target> <targetObjective> = <source> <sourceObjective> → execute` | `score-compare`, `select`, `select-mate` | yes | 199 | L | M |
| `execute if score <target> <targetObjective> > <source> <sourceObjective> → execute` | `score-compare` | yes | 199 | L | M |
| `execute if score <target> <targetObjective> >= <source> <sourceObjective> → execute` | `score-compare` | yes | 199 | L | M |
| `execute if score <target> <targetObjective> matches <range> → execute` | `select`, `select-mate` | yes | 175 | L | M |
| `execute if slots block <source> <slots> → execute` | `block-items` | yes | 9154 | L | M |
| `execute if slots entity <source> <slots> → execute` | `clear` | yes | 5258 | L | M |
| `execute if stopwatch <id> <range> → execute` | `world-commands` | yes | 29 | L | M |
| `execute in <dimension> → execute` | `rocket-portal`, `nether-water`, `squid-away` +59 | yes | 25090 | L | M |
| `execute on attacker → execute` | `interactions`, `hurt-save`, `world-commands` | yes | 421 | L | M |
| `execute on controller → execute` | `vehicle-events`, `world-commands`, `ride-leave` +1 | yes | 4 | L | M |
| `execute on leasher → execute` | `vehicle-events` | yes | 4 | L | M |
| `execute on origin → execute` | `world-commands`, `store-orphans` | yes | 394 | L | M |
| `execute on owner → execute` | `world-commands`, `store-orphans` | yes | 1660 | L | M |
| `execute on passengers → execute` | `markers`, `interactions`, `mannequin-riders` +6 | yes | 433 | L | M |
| `execute on target → execute` | `interactions`, `world-commands` | yes | 3184 | L | M |
| `execute on vehicle → execute` | `displays`, `mannequin-riders`, `mannequin-back` +6 | yes | 965 | L | M |
| `execute positioned as <targets> → execute` | `select`, `select-mate`, `selectors` | yes | 20804 | L | M |
| `execute positioned over <heightmap> → execute` | `command-held`, `select`, `select-mate` +2 | yes | 960 | L | M |
| `execute positioned <pos> → execute` | `bastion-placed`, `trial-placed`, `chunk-spawns` +28 | yes | 9 | L | M |
| `execute rotated as <targets> → execute` | `select`, `select-mate` | yes | 20804 | L | M |
| `execute rotated <rot> → execute` | `select`, `select-mate` | yes | 20 | L | M |
| `execute run → a command` | `raid-patrolling`, `rocket-portal`, `raid-celebrate` +157 | yes | 1166 | L | M |
| `execute store result block <target> <path> byte <scale> → execute` | `store-block` | yes | 362 | L | M |
| `execute store result block <target> <path> double <scale> → execute` | none | yes | 205 | L | M |
| `execute store result block <target> <path> float <scale> → execute` | none | yes | 610 | L | M |
| `execute store result block <target> <path> int <scale> → execute` | `store-block` | yes | 407 | L | M |
| `execute store result block <target> <path> long <scale> → execute` | none | yes | 493 | L | M |
| `execute store result block <target> <path> short <scale> → execute` | `store-block` | yes | 194 | L | M |
| `execute store result bossbar <id> max → execute` | none | yes | 2173 | L | M |
| `execute store result bossbar <id> value → execute` | `select`, `select-mate`, `bossbars` +1 | yes | 6861 | L | M |
| `execute store result entity <target> <path> byte <scale> → execute` | none | yes | 362 | L | M |
| `execute store result entity <target> <path> double <scale> → execute` | none | yes | 205 | L | M |
| `execute store result entity <target> <path> float <scale> → execute` | `select`, `select-mate` | yes | 610 | L | M |
| `execute store result entity <target> <path> int <scale> → execute` | none | yes | 407 | L | M |
| `execute store result entity <target> <path> long <scale> → execute` | none | yes | 493 | L | M |
| `execute store result entity <target> <path> short <scale> → execute` | none | yes | 194 | L | M |
| `execute store result score <targets> <objective> → execute` | `select`, `select-mate`, `store-orphans` | yes | 199 | L | M |
| `execute store result storage <target> <path> byte <scale> → execute` | `select`, `select-mate` | yes | 362 | L | M |
| `execute store result storage <target> <path> double <scale> → execute` | `select`, `select-mate` | yes | 205 | L | M |
| `execute store result storage <target> <path> float <scale> → execute` | `select`, `select-mate` | yes | 610 | L | M |
| `execute store result storage <target> <path> int <scale> → execute` | `select`, `select-mate` | yes | 407 | L | M |
| `execute store result storage <target> <path> long <scale> → execute` | `select`, `select-mate` | yes | 493 | L | M |
| `execute store result storage <target> <path> short <scale> → execute` | `select`, `select-mate` | yes | 194 | L | M |
| `execute store success block <target> <path> byte <scale> → execute` | `store-block` | yes | 362 | L | M |
| `execute store success block <target> <path> double <scale> → execute` | none | yes | 205 | L | M |
| `execute store success block <target> <path> float <scale> → execute` | none | yes | 610 | L | M |
| `execute store success block <target> <path> int <scale> → execute` | none | yes | 407 | L | M |
| `execute store success block <target> <path> long <scale> → execute` | none | yes | 493 | L | M |
| `execute store success block <target> <path> short <scale> → execute` | none | yes | 194 | L | M |
| `execute store success bossbar <id> max → execute` | `bossbars`, `bossbars-mate` | yes | 2173 | L | M |
| `execute store success bossbar <id> value → execute` | none | yes | 6861 | L | M |
| `execute store success entity <target> <path> byte <scale> → execute` | none | yes | 362 | L | M |
| `execute store success entity <target> <path> double <scale> → execute` | none | yes | 205 | L | M |
| `execute store success entity <target> <path> float <scale> → execute` | none | yes | 610 | L | M |
| `execute store success entity <target> <path> int <scale> → execute` | none | yes | 407 | L | M |
| `execute store success entity <target> <path> long <scale> → execute` | none | yes | 493 | L | M |
| `execute store success entity <target> <path> short <scale> → execute` | none | yes | 194 | L | M |
| `execute store success score <targets> <objective> → execute` | `score-compare`, `select`, `select-mate` | yes | 199 | L | M |
| `execute store success storage <target> <path> byte <scale> → execute` | none | yes | 362 | L | M |
| `execute store success storage <target> <path> double <scale> → execute` | none | yes | 205 | L | M |
| `execute store success storage <target> <path> float <scale> → execute` | none | yes | 610 | L | M |
| `execute store success storage <target> <path> int <scale> → execute` | `select`, `select-mate` | yes | 407 | L | M |
| `execute store success storage <target> <path> long <scale> → execute` | none | yes | 493 | L | M |
| `execute store success storage <target> <path> short <scale> → execute` | none | yes | 194 | L | M |
| `execute summon <entity> → execute` | `world-commands`, `vehicle-steps` | yes | 48 | L | M |
| `execute unless biome <pos> <biome> → execute` | `block-items` | yes | 1170 | L | M |
| `execute unless block <pos> <block> → execute` | none | yes | 9154 | L | M |
| `execute unless blocks <start> <end> <destination> all → execute` | none | yes | 5553 | L | M |
| `execute unless blocks <start> <end> <destination> masked → execute` | `masked-blocks` | yes | 52 | L | M |
| `execute unless data block <source> <path> → execute` | none | yes | 9154 | L | M |
| `execute unless data entity <source> <path> → execute` | `cal1469-vehicles`, `cal1473-vehicles`, `cal1477-vehicles` +2 | yes | 5258 | L | M |
| `execute unless data storage <source> <path> → execute` | `select`, `select-mate` | yes | 594 | L | M |
| `execute unless dimension <dimension> → execute` | none | yes | 1040 | L | M |
| `execute unless entity <entities> → execute` | `riders-if`, `select`, `select-mate` +11 | yes | 5258 | L | M |
| `execute unless function <name> → execute` | `select`, `select-mate` | yes | 509 | L | M |
| `execute unless items block <source> <slots> <item_predicate> → execute` | `block-items` | yes | 9154 | L | M |
| `execute unless items entity <source> <slots> <item_predicate> → execute` | `clear` | yes | 5258 | L | M |
| `execute unless loaded <pos> → execute` | none | yes | 873 | L | M |
| `execute unless predicate <predicate> → execute` | `suggest-registries`, `select`, `select-mate` | yes | 294 | L | M |
| `execute unless score <target> <targetObjective> < <source> <sourceObjective> → execute` | `score-compare` | yes | 199 | L | M |
| `execute unless score <target> <targetObjective> <= <source> <sourceObjective> → execute` | `score-compare` | yes | 199 | L | M |
| `execute unless score <target> <targetObjective> = <source> <sourceObjective> → execute` | `score-compare` | yes | 199 | L | M |
| `execute unless score <target> <targetObjective> > <source> <sourceObjective> → execute` | `score-compare` | yes | 199 | L | M |
| `execute unless score <target> <targetObjective> >= <source> <sourceObjective> → execute` | `score-compare` | yes | 199 | L | M |
| `execute unless score <target> <targetObjective> matches <range> → execute` | `score-compare` | yes | 175 | L | M |
| `execute unless slots block <source> <slots> → execute` | none | yes | 9154 | L | M |
| `execute unless slots entity <source> <slots> → execute` | none | yes | 5258 | L | M |
| `execute unless stopwatch <id> <range> → execute` | none | yes | 29 | L | M |
| `experience add <target> <amount>` | none | yes | 3249 | L | M |
| `experience add <target> <amount> levels` | none | yes | 3797 | L | M |
| `experience add <target> <amount> points` | none | yes | 324 | L | M |
| `experience query <target> levels` | none | yes | 3797 | L | M |
| `experience query <target> points` | `shear-worn`, `fox-thrown`, `bred-before` | yes | 324 | L | M |
| `experience set <target> <amount>` | none | yes | 3171 | L | M |
| `experience set <target> <amount> levels` | `catalyst-unliving`, `enchanting`, `anvil` +8 | yes | 3797 | L | M |
| `experience set <target> <amount> points` | none | yes | 324 | L | M |
| `fetchprofile entity <entity>` | `mannequins`, `world-commands` | yes | 5258 | L | M |
| `fetchprofile id <id>` | none | yes | 16467 | L | M |
| `fetchprofile name <name>` | `world-commands` | yes | 9174 | L | M |
| `fill <from> <to> <block>` | `cure`, `hopper-cart-menu`, `frame-refused` +373 | yes | 316 | L | M |
| `fill <from> <to> <block> destroy` | `select`, `select-mate`, `camp-chest-open` | yes | 46 | L | M |
| `fill <from> <to> <block> hollow` | `cure`, `spawners`, `spawner-kinds` +28 | yes | 6 | L | M |
| `fill <from> <to> <block> keep` | `select`, `select-mate` | yes | 755 | L | M |
| `fill <from> <to> <block> outline` | `select`, `select-mate` | yes | 29 | L | M |
| `fill <from> <to> <block> replace` | none | yes | 146 | L | M |
| `fill <from> <to> <block> replace <filter>` | `rocket-portal`, `leaves-decay`, `stem-fruit` +269 | yes | 146 | L | M |
| `fill <from> <to> <block> replace <filter> destroy` | none | yes | 46 | L | M |
| `fill <from> <to> <block> replace <filter> hollow` | none | yes | 6 | L | M |
| `fill <from> <to> <block> replace <filter> outline` | none | yes | 29 | L | M |
| `fill <from> <to> <block> replace <filter> strict` | none | yes | 100 | L | M |
| `fill <from> <to> <block> strict` | `fill-loads` | yes | 100 | L | M |
| `fillbiome <from> <to> <biome>` | `snow-ice`, `steam-wear`, `command-held` +5 | yes | 13 | L | M |
| `fillbiome <from> <to> <biome> replace <filter>` | `world-commands` | yes | 146 | L | M |
| `forceload add <from>` | `kill-blows`, `nether-water`, `squid-away` +52 | yes | 3249 | L | M |
| `forceload add <from> <to>` | `rocket-portal`, `rocket-respawn`, `rocket-reload` +41 | yes | 3249 | L | M |
| `forceload query` | `forceload` | yes | 154 | L | M |
| `forceload query <pos>` | `forceload` | yes | 154 | L | M |
| `forceload remove all` | `bastion-placed`, `trial-placed`, `thunder` +5 | yes | 5553 | L | M |
| `forceload remove <from>` | `portal-stuck`, `dragon-part-commands`, `silverfish-push` +27 | yes | 1802 | L | M |
| `forceload remove <from> <to>` | `ore-unsaved`, `structure-reload`, `count-unsaved` +11 | yes | 1802 | L | M |
| `function <name>` | `adventure-checks`, `packet-fails`, `select` +5 | yes | 509 | L | M |
| `function <name> <arguments>` | `adventure-checks`, `select`, `select-mate` +1 | yes | 509 | L | M |
| `function <name> with block <source>` | none | yes | 9154 | L | M |
| `function <name> with block <source> <path>` | none | yes | 9154 | L | M |
| `function <name> with entity <source>` | none | yes | 5258 | L | M |
| `function <name> with entity <source> <path>` | none | yes | 5258 | L | M |
| `function <name> with storage <source>` | `select`, `select-mate` | yes | 594 | L | M |
| `function <name> with storage <source> <path>` | `select`, `select-mate` | yes | 594 | L | M |
| `gamemode <gamemode>` | `fox-eat`, `fox-kit`, `hopper-cart-menu` +909 | yes | 51 | L | M |
| `gamemode <gamemode> <target>` | `trial-pair`, `trial-pair-mate`, `select` +72 | yes | 51 | L | M |
| `gamerule advance_time` | none | yes | 36 | L | M |
| `gamerule advance_time <value>` | `gamerules`, `cal1485-villager-stand` | yes | 36 | L | M |
| `gamerule advance_weather` | `preset-debug` | yes | 28 | L | M |
| `gamerule advance_weather <value>` | `weather-cycle` | yes | 28 | L | M |
| `gamerule allow_entering_nether_using_portals` | none | yes | 14 | L | M |
| `gamerule allow_entering_nether_using_portals <value>` | none | yes | 14 | L | M |
| `gamerule block_drops` | none | yes | 35 | L | M |
| `gamerule block_drops <value>` | `brush-no-drops` | yes | 35 | L | M |
| `gamerule block_explosion_drop_decay` | none | no | 9 | L | M |
| `gamerule block_explosion_drop_decay <value>` | none | no | 9 | L | M |
| `gamerule command_block_output` | none | yes | 8 | L | M |
| `gamerule command_block_output <value>` | none | yes | 8 | L | M |
| `gamerule command_blocks_work` | none | yes | 12 | L | M |
| `gamerule command_blocks_work <value>` | none | yes | 12 | L | M |
| `gamerule drowning_damage` | none | yes | 9 | L | M |
| `gamerule drowning_damage <value>` | none | yes | 9 | L | M |
| `gamerule elytra_movement_check` | none | yes | 8 | L | M |
| `gamerule elytra_movement_check <value>` | none | yes | 8 | L | M |
| `gamerule ender_pearls_vanish_on_death` | none | yes | 13 | L | M |
| `gamerule ender_pearls_vanish_on_death <value>` | none | yes | 13 | L | M |
| `gamerule entity_drops` | none | yes | 69 | L | M |
| `gamerule entity_drops <value>` | none | yes | 69 | L | M |
| `gamerule fall_damage` | `picks` | yes | 17 | L | M |
| `gamerule fall_damage <value>` | `immune-order` | yes | 17 | L | M |
| `gamerule fire_damage` | none | yes | 9 | L | M |
| `gamerule fire_damage <value>` | none | yes | 9 | L | M |
| `gamerule fire_spread_radius_around_player` | none | yes | 15 | L | M |
| `gamerule fire_spread_radius_around_player <value>` | `conversion-names` | yes | 15 | L | M |
| `gamerule forgive_dead_players` | none | yes | 47 | L | M |
| `gamerule forgive_dead_players <value>` | none | yes | 47 | L | M |
| `gamerule freeze_damage` | none | yes | 9 | L | M |
| `gamerule freeze_damage <value>` | none | yes | 9 | L | M |
| `gamerule global_sound_events` | none | yes | 12 | L | M |
| `gamerule global_sound_events <value>` | none | yes | 12 | L | M |
| `gamerule immediate_respawn` | none | yes | 13 | L | M |
| `gamerule immediate_respawn <value>` | `gamerules` | yes | 13 | L | M |
| `gamerule keep_inventory` | `rule-quoted`, `gamerules` | yes | 33 | L | M |
| `gamerule keep_inventory <value>` | `rule-screen`, `gamerules` | yes | 33 | L | M |
| `gamerule lava_source_conversion` | none | yes | 22 | L | M |
| `gamerule lava_source_conversion <value>` | none | yes | 22 | L | M |
| `gamerule limited_crafting` | none | yes | 19 | L | M |
| `gamerule limited_crafting <value>` | `limited-crafting`, `gamerules` | yes | 19 | L | M |
| `gamerule locator_bar` | none | yes | 36 | L | M |
| `gamerule locator_bar <value>` | `gamerules` | yes | 36 | L | M |
| `gamerule log_admin_commands` | none | yes | 7 | L | M |
| `gamerule log_admin_commands <value>` | none | yes | 7 | L | M |
| `gamerule max_block_modifications` | none | yes | 28 | L | M |
| `gamerule max_block_modifications <value>` | none | yes | 28 | L | M |
| `gamerule max_command_forks` | none | yes | 9 | L | M |
| `gamerule max_command_forks <value>` | `command-limits` | yes | 9 | L | M |
| `gamerule max_command_sequence_length` | none | yes | 10 | L | M |
| `gamerule max_command_sequence_length <value>` | `command-limits` | yes | 10 | L | M |
| `gamerule max_entity_cramming` | `picks` | yes | 16 | L | M |
| `gamerule max_entity_cramming <value>` | `boat-crammed` | yes | 16 | L | M |
| `gamerule max_minecart_speed` | none | yes | 17 | L | M |
| `gamerule max_minecart_speed <value>` | `new-minecarts` | yes | 17 | L | M |
| `gamerule max_snow_accumulation_height` | none | yes | 16 | L | M |
| `gamerule max_snow_accumulation_height <value>` | `snow-ice` | yes | 16 | L | M |
| `gamerule mob_drops` | none | yes | 45 | L | M |
| `gamerule mob_drops <value>` | `cal1453-animals`, `death-loot` | yes | 45 | L | M |
| `gamerule mob_explosion_drop_decay` | none | no | 9 | L | M |
| `gamerule mob_explosion_drop_decay <value>` | none | no | 9 | L | M |
| `gamerule mob_griefing` | none | yes | 162 | L | M |
| `gamerule mob_griefing <value>` | `creeper-heads`, `crystal-griefing`, `nautilus-stand` +8 | yes | 162 | L | M |
| `gamerule natural_health_regeneration` | none | yes | 11 | L | M |
| `gamerule natural_health_regeneration <value>` | none | yes | 11 | L | M |
| `gamerule player_movement_check` | none | yes | 11 | L | M |
| `gamerule player_movement_check <value>` | none | yes | 11 | L | M |
| `gamerule players_nether_portal_creative_delay` | none | no | 13 | L | M |
| `gamerule players_nether_portal_creative_delay <value>` | none | no | 13 | L | M |
| `gamerule players_nether_portal_default_delay` | none | no | 15 | L | M |
| `gamerule players_nether_portal_default_delay <value>` | none | no | 15 | L | M |
| `gamerule players_sleeping_percentage` | none | yes | 13 | L | M |
| `gamerule players_sleeping_percentage <value>` | none | yes | 13 | L | M |
| `gamerule projectiles_can_break_blocks` | none | yes | 24 | L | M |
| `gamerule projectiles_can_break_blocks <value>` | none | yes | 24 | L | M |
| `gamerule pvp` | none | yes | 50 | L | M |
| `gamerule pvp <value>` | none | yes | 50 | L | M |
| `gamerule raids` | none | yes | 233 | L | M |
| `gamerule raids <value>` | none | yes | 233 | L | M |
| `gamerule random_tick_speed` | none | yes | 32 | L | M |
| `gamerule random_tick_speed <value>` | `farmland-dry`, `leaves-decay`, `snow-ice` +11 | yes | 32 | L | M |
| `gamerule reduced_debug_info` | none | yes | 15 | L | M |
| `gamerule reduced_debug_info <value>` | `gamerules` | yes | 15 | L | M |
| `gamerule respawn_radius` | none | yes | 31 | L | M |
| `gamerule respawn_radius <value>` | none | yes | 31 | L | M |
| `gamerule send_command_feedback` | none | yes | 15 | L | M |
| `gamerule send_command_feedback <value>` | `placed-setups`, `dragon-picked`, `dragon-part-commands` +6 | yes | 15 | L | M |
| `gamerule show_advancement_messages` | `start-legacy` | yes | 27 | L | M |
| `gamerule show_advancement_messages <value>` | none | yes | 27 | L | M |
| `gamerule show_death_messages` | none | yes | 25 | L | M |
| `gamerule show_death_messages <value>` | none | yes | 25 | L | M |
| `gamerule spawn_mobs` | none | yes | 18 | L | M |
| `gamerule spawn_mobs <value>` | `trial-dispensing`, `trial-spawners`, `trial-pair` +20 | yes | 18 | L | M |
| `gamerule spawn_monsters` | none | yes | 14 | L | M |
| `gamerule spawn_monsters <value>` | `fortress-spawns`, `outpost-spawns`, `nightmares` +5 | yes | 14 | L | M |
| `gamerule spawn_patrols` | none | yes | 9 | L | M |
| `gamerule spawn_patrols <value>` | `trial-dispensing`, `trial-spawners`, `trial-pair` +15 | yes | 9 | L | M |
| `gamerule spawn_phantoms` | none | yes | 16 | L | M |
| `gamerule spawn_phantoms <value>` | `trial-dispensing`, `trial-spawners`, `trial-pair` +15 | yes | 16 | L | M |
| `gamerule spawn_wandering_traders` | none | yes | 9 | L | M |
| `gamerule spawn_wandering_traders <value>` | `trial-dispensing`, `trial-spawners`, `trial-pair` +15 | yes | 9 | L | M |
| `gamerule spawn_wardens` | none | yes | 15 | L | M |
| `gamerule spawn_wardens <value>` | none | yes | 15 | L | M |
| `gamerule spawner_blocks_work` | none | yes | 11 | L | M |
| `gamerule spawner_blocks_work <value>` | `chat-hidden` | yes | 11 | L | M |
| `gamerule spectators_generate_chunks` | none | yes | 11 | L | M |
| `gamerule spectators_generate_chunks <value>` | `unload-removed`, `enderman-saved`, `spectator-chunks` | yes | 11 | L | M |
| `gamerule spread_vines` | none | yes | 14 | L | M |
| `gamerule spread_vines <value>` | none | yes | 14 | L | M |
| `gamerule tnt_explodes` | none | yes | 93 | L | M |
| `gamerule tnt_explodes <value>` | `tnt-minecarts`, `sulfur-dispense` | yes | 93 | L | M |
| `gamerule tnt_explosion_drop_decay` | none | no | 10 | L | M |
| `gamerule tnt_explosion_drop_decay <value>` | none | no | 10 | L | M |
| `gamerule universal_anger` | none | yes | 44 | L | M |
| `gamerule universal_anger <value>` | `wolf-llama-anger` | yes | 44 | L | M |
| `gamerule water_source_conversion` | none | yes | 21 | L | M |
| `gamerule water_source_conversion <value>` | none | yes | 21 | L | M |
| `give <targets> <item>` | `bundle-weights`, `select`, `select-mate` +2 | yes | 257 | L | M |
| `give <targets> <item> <count>` | `arrow-thorns`, `looting-shot`, `limited-crafting` +27 | yes | 257 | L | M |
| `help` | `talk`, `talk-mate` | yes | 17 | L | M |
| `help <command>` | `talk`, `talk-mate` | yes | 17 | L | M |
| `item fill block <target> <slots> from block <source> <sourceSlots>` | none | yes | 9154 | L | M |
| `item fill block <target> <slots> from block <source> <sourceSlots> <modifier>` | none | yes | 9154 | L | M |
| `item fill block <target> <slots> from entity <source> <sourceSlots>` | none | yes | 5258 | L | M |
| `item fill block <target> <slots> from entity <source> <sourceSlots> <modifier>` | none | yes | 5258 | L | M |
| `item fill block <target> <slots> with <item>` | none | yes | 8298 | L | M |
| `item fill block <target> <slots> with <item> <count>` | none | yes | 8298 | L | M |
| `item fill entity <target> <slots> from block <source> <sourceSlots>` | none | yes | 9154 | L | M |
| `item fill entity <target> <slots> from block <source> <sourceSlots> <modifier>` | none | yes | 9154 | L | M |
| `item fill entity <target> <slots> from entity <source> <sourceSlots>` | none | yes | 5258 | L | M |
| `item fill entity <target> <slots> from entity <source> <sourceSlots> <modifier>` | none | yes | 5258 | L | M |
| `item fill entity <target> <slots> with <item>` | `select`, `select-mate` | yes | 8298 | L | M |
| `item fill entity <target> <slots> with <item> <count>` | none | yes | 8298 | L | M |
| `item modify block <target> <slots> <modifier>` | `block-items` | yes | 9154 | L | M |
| `item modify entity <target> <slots> <modifier>` | `adventure-checks`, `item-functions`, `display-slots` +13 | yes | 5258 | L | M |
| `item override block <target> <slots> from block <source> <sourceSlots>` | none | yes | 9154 | L | M |
| `item override block <target> <slots> from block <source> <sourceSlots> <modifier>` | none | yes | 9154 | L | M |
| `item override block <target> <slots> from entity <source> <sourceSlots>` | none | yes | 5258 | L | M |
| `item override block <target> <slots> from entity <source> <sourceSlots> <modifier>` | none | yes | 5258 | L | M |
| `item override block <target> <slots> with <item>` | none | yes | 8298 | L | M |
| `item override block <target> <slots> with <item> <count>` | none | yes | 8298 | L | M |
| `item override entity <target> <slots> from block <source> <sourceSlots>` | none | yes | 9154 | L | M |
| `item override entity <target> <slots> from block <source> <sourceSlots> <modifier>` | none | yes | 9154 | L | M |
| `item override entity <target> <slots> from entity <source> <sourceSlots>` | none | yes | 5258 | L | M |
| `item override entity <target> <slots> from entity <source> <sourceSlots> <modifier>` | `select`, `select-mate` | yes | 5258 | L | M |
| `item override entity <target> <slots> with <item>` | none | yes | 8298 | L | M |
| `item override entity <target> <slots> with <item> <count>` | none | yes | 8298 | L | M |
| `item replace block <target> <slots> from block <source> <sourceSlots>` | none | yes | 9154 | L | M |
| `item replace block <target> <slots> from block <source> <sourceSlots> <modifier>` | none | yes | 9154 | L | M |
| `item replace block <target> <slots> from entity <source> <sourceSlots>` | `crafter-maps`, `block-items` | yes | 5258 | L | M |
| `item replace block <target> <slots> from entity <source> <sourceSlots> <modifier>` | none | yes | 5258 | L | M |
| `item replace block <target> <slots> with <item>` | `pack-recipes`, `item-loot-untouched`, `shelf-commands` +2 | yes | 8298 | L | M |
| `item replace block <target> <slots> with <item> <count>` | `redstone-gaps`, `shelf-loot`, `shelf-commands` +6 | yes | 8298 | L | M |
| `item replace entity <target> <slots> from block <source> <sourceSlots>` | `crafter-maps`, `bundle-weights`, `adventure-hoppers` +1 | yes | 9154 | L | M |
| `item replace entity <target> <slots> from block <source> <sourceSlots> <modifier>` | none | yes | 9154 | L | M |
| `item replace entity <target> <slots> from entity <source> <sourceSlots>` | `adventure-checks`, `rocket-wire`, `bundle-weights` +6 | yes | 5258 | L | M |
| `item replace entity <target> <slots> from entity <source> <sourceSlots> <modifier>` | none | yes | 5258 | L | M |
| `item replace entity <target> <slots> with <item>` | `fox-kit`, `hopper-cart-menu`, `spawner-eggs` +421 | yes | 8298 | L | M |
| `item replace entity <target> <slots> with <item> <count>` | `cure`, `hopper-cart-menu`, `frame-refused` +220 | yes | 8298 | L | M |
| `jfr start` | none | yes | 2076 | L | M |
| `jfr stop` | `world-commands` | yes | 407 | L | M |
| `kick <targets>` | `world-commands` | yes | 25 | L | M |
| `kick <targets> <reason>` | `world-commands` | yes | 25 | L | M |
| `kill` | `hardcore`, `select`, `select-mate` +3 | yes | 109 | L | M |
| `kill <targets>` | `raid-banner`, `raid-patrolling`, `rocket-respawn` +440 | yes | 109 | L | M |
| `list` | `talk`, `talk-mate`, `select` +3 | yes | 5337 | L | M |
| `list uuids` | `talk`, `talk-mate` | yes | 54 | L | M |
| `locate biome <biome>` | `flat-structures`, `flat-layers`, `flat-features` +6 | yes | 1170 | L | M |
| `locate poi <poi>` | `locate-saved`, `locate` | yes | 126 | L | M |
| `locate structure <structure>` | `flat-structures`, `flat-preset`, `flat-layers` +8 | yes | 626 | L | M |
| `loot give <players> fish <loot_table> <pos>` | `world-commands` | yes | 207 | L | M |
| `loot give <players> fish <loot_table> <pos> mainhand` | none | no | 49 | L | M |
| `loot give <players> fish <loot_table> <pos> offhand` | `world-commands` | yes | 74 | L | M |
| `loot give <players> fish <loot_table> <pos> <tool>` | none | yes | 207 | L | M |
| `loot give <players> kill <target>` | `dragon-part-commands`, `world-commands`, `loot-entity-predicates` | yes | 109 | L | M |
| `loot give <players> loot <loot_table>` | `lurk-camp-chest`, `bundle-weights`, `suggest-registries` +11 | yes | 1737 | L | M |
| `loot give <players> mine <pos>` | `bundle-weights`, `loot-limits` | yes | 429 | L | M |
| `loot give <players> mine <pos> mainhand` | none | no | 49 | L | M |
| `loot give <players> mine <pos> offhand` | none | yes | 74 | L | M |
| `loot give <players> mine <pos> <tool>` | none | yes | 429 | L | M |
| `loot insert <targetPos> fish <loot_table> <pos>` | none | yes | 207 | L | M |
| `loot insert <targetPos> fish <loot_table> <pos> mainhand` | none | no | 49 | L | M |
| `loot insert <targetPos> fish <loot_table> <pos> offhand` | none | yes | 74 | L | M |
| `loot insert <targetPos> fish <loot_table> <pos> <tool>` | none | yes | 207 | L | M |
| `loot insert <targetPos> kill <target>` | none | yes | 109 | L | M |
| `loot insert <targetPos> loot <loot_table>` | `shelf-loot`, `shelf-commands`, `world-commands` +1 | yes | 1737 | L | M |
| `loot insert <targetPos> mine <pos>` | none | yes | 429 | L | M |
| `loot insert <targetPos> mine <pos> mainhand` | none | no | 49 | L | M |
| `loot insert <targetPos> mine <pos> offhand` | none | yes | 74 | L | M |
| `loot insert <targetPos> mine <pos> <tool>` | none | yes | 429 | L | M |
| `loot replace block <targetPos> <slot> <count> fish <loot_table> <pos>` | none | yes | 207 | L | M |
| `loot replace block <targetPos> <slot> <count> fish <loot_table> <pos> mainhand` | none | no | 49 | L | M |
| `loot replace block <targetPos> <slot> <count> fish <loot_table> <pos> offhand` | none | yes | 74 | L | M |
| `loot replace block <targetPos> <slot> <count> fish <loot_table> <pos> <tool>` | none | yes | 207 | L | M |
| `loot replace block <targetPos> <slot> <count> kill <target>` | `world-commands` | yes | 109 | L | M |
| `loot replace block <targetPos> <slot> <count> loot <loot_table>` | `world-commands` | yes | 1737 | L | M |
| `loot replace block <targetPos> <slot> <count> mine <pos>` | none | yes | 429 | L | M |
| `loot replace block <targetPos> <slot> <count> mine <pos> mainhand` | none | no | 49 | L | M |
| `loot replace block <targetPos> <slot> <count> mine <pos> offhand` | none | yes | 74 | L | M |
| `loot replace block <targetPos> <slot> <count> mine <pos> <tool>` | none | yes | 429 | L | M |
| `loot replace block <targetPos> <slot> fish <loot_table> <pos>` | none | yes | 207 | L | M |
| `loot replace block <targetPos> <slot> fish <loot_table> <pos> mainhand` | none | no | 49 | L | M |
| `loot replace block <targetPos> <slot> fish <loot_table> <pos> offhand` | none | yes | 74 | L | M |
| `loot replace block <targetPos> <slot> fish <loot_table> <pos> <tool>` | none | yes | 207 | L | M |
| `loot replace block <targetPos> <slot> kill <target>` | none | yes | 109 | L | M |
| `loot replace block <targetPos> <slot> loot <loot_table>` | `shelf-loot`, `item-loot-untouched`, `world-commands` | yes | 1737 | L | M |
| `loot replace block <targetPos> <slot> mine <pos>` | none | yes | 429 | L | M |
| `loot replace block <targetPos> <slot> mine <pos> mainhand` | none | no | 49 | L | M |
| `loot replace block <targetPos> <slot> mine <pos> offhand` | none | yes | 74 | L | M |
| `loot replace block <targetPos> <slot> mine <pos> <tool>` | none | yes | 429 | L | M |
| `loot replace entity <entities> <slot> <count> fish <loot_table> <pos>` | none | yes | 207 | L | M |
| `loot replace entity <entities> <slot> <count> fish <loot_table> <pos> mainhand` | none | no | 49 | L | M |
| `loot replace entity <entities> <slot> <count> fish <loot_table> <pos> offhand` | none | yes | 74 | L | M |
| `loot replace entity <entities> <slot> <count> fish <loot_table> <pos> <tool>` | none | yes | 207 | L | M |
| `loot replace entity <entities> <slot> <count> kill <target>` | none | yes | 109 | L | M |
| `loot replace entity <entities> <slot> <count> loot <loot_table>` | `mob-slots`, `world-commands` | yes | 1737 | L | M |
| `loot replace entity <entities> <slot> <count> mine <pos>` | none | yes | 429 | L | M |
| `loot replace entity <entities> <slot> <count> mine <pos> mainhand` | none | no | 49 | L | M |
| `loot replace entity <entities> <slot> <count> mine <pos> offhand` | none | yes | 74 | L | M |
| `loot replace entity <entities> <slot> <count> mine <pos> <tool>` | none | yes | 429 | L | M |
| `loot replace entity <entities> <slot> fish <loot_table> <pos>` | none | yes | 207 | L | M |
| `loot replace entity <entities> <slot> fish <loot_table> <pos> mainhand` | none | no | 49 | L | M |
| `loot replace entity <entities> <slot> fish <loot_table> <pos> offhand` | none | yes | 74 | L | M |
| `loot replace entity <entities> <slot> fish <loot_table> <pos> <tool>` | none | yes | 207 | L | M |
| `loot replace entity <entities> <slot> kill <target>` | none | yes | 109 | L | M |
| `loot replace entity <entities> <slot> loot <loot_table>` | `adventure-checks`, `world-commands`, `camp-chest-open` +2 | yes | 1737 | L | M |
| `loot replace entity <entities> <slot> mine <pos>` | none | yes | 429 | L | M |
| `loot replace entity <entities> <slot> mine <pos> mainhand` | none | no | 49 | L | M |
| `loot replace entity <entities> <slot> mine <pos> offhand` | none | yes | 74 | L | M |
| `loot replace entity <entities> <slot> mine <pos> <tool>` | none | yes | 429 | L | M |
| `loot spawn <targetPos> fish <loot_table> <pos>` | none | yes | 207 | L | M |
| `loot spawn <targetPos> fish <loot_table> <pos> mainhand` | none | no | 49 | L | M |
| `loot spawn <targetPos> fish <loot_table> <pos> offhand` | none | yes | 74 | L | M |
| `loot spawn <targetPos> fish <loot_table> <pos> <tool>` | none | yes | 207 | L | M |
| `loot spawn <targetPos> kill <target>` | `world-commands` | yes | 109 | L | M |
| `loot spawn <targetPos> loot <loot_table>` | `world-commands`, `random-sequences`, `store-orphans` | yes | 1737 | L | M |
| `loot spawn <targetPos> mine <pos>` | `command-held`, `world-commands` | yes | 429 | L | M |
| `loot spawn <targetPos> mine <pos> mainhand` | `world-commands` | no | 49 | L | M |
| `loot spawn <targetPos> mine <pos> offhand` | none | yes | 74 | L | M |
| `loot spawn <targetPos> mine <pos> <tool>` | `world-commands` | yes | 429 | L | M |
| `me <action>` | `talk`, `talk-mate` | yes | 916 | L | M |
| `msg <targets> <message>` | `talk`, `talk-mate`, `select` +2 | yes | 55 | L | M |
| `op <targets>` | `world-commands` | yes | 566 | L | M |
| `pardon <targets>` | `world-commands`, `list-reads` | yes | 18 | L | M |
| `pardon-ip <target>` | `world-commands`, `list-reads` | no | 0 | H | M |
| `particle <name>` | `commands-4`, `world-commands` | yes | 306 | L | M |
| `particle <name> <pos>` | `chat-8` | yes | 306 | L | M |
| `particle <name> <pos> <delta> <speed> <count>` | `world-commands` | yes | 306 | L | M |
| `particle <name> <pos> <delta> <speed> <count> force` | `world-commands` | yes | 131 | L | M |
| `particle <name> <pos> <delta> <speed> <count> force <viewers>` | `particle-entity` | yes | 131 | L | M |
| `particle <name> <pos> <delta> <speed> <count> normal` | `world-commands` | yes | 171 | L | M |
| `particle <name> <pos> <delta> <speed> <count> normal <viewers>` | `world-commands` | yes | 171 | L | M |
| `perf start` | none | yes | 2076 | L | M |
| `perf stop` | `world-commands` | yes | 407 | L | M |
| `place feature <feature>` | `suggest-registries`, `place-commands` | yes | 286 | L | M |
| `place feature <feature> <pos>` | `leaves-decay`, `ore-unsaved`, `place-commands` +11 | yes | 286 | L | M |
| `place jigsaw <pool> <target> <max_depth>` | `place-commands`, `jigsaw-unloaded` | yes | 121 | L | M |
| `place jigsaw <pool> <target> <max_depth> <position>` | `commands-4`, `place-commands`, `place-edge` +11 | yes | 121 | L | M |
| `place structure <structure>` | `place-commands` | yes | 626 | L | M |
| `place structure <structure> <pos>` | `bastion-placed`, `trial-placed`, `commands-4` +9 | yes | 626 | L | M |
| `place template <template>` | `structure-saves`, `place-commands`, `reload-templates` | yes | 446 | L | M |
| `place template <template> <pos>` | `redstone-gaps`, `place-commands`, `gravity-live` +6 | yes | 446 | L | M |
| `place template <template> <pos> <rotation>` | `place-commands`, `place-edge` | yes | 446 | L | M |
| `place template <template> <pos> <rotation> <mirror>` | `place-commands` | yes | 446 | L | M |
| `place template <template> <pos> <rotation> <mirror> <integrity>` | none | yes | 446 | L | M |
| `place template <template> <pos> <rotation> <mirror> <integrity> <seed>` | `template-loot`, `place-commands` | yes | 446 | L | M |
| `place template <template> <pos> <rotation> <mirror> <integrity> <seed> strict` | `place-commands` | yes | 100 | L | M |
| `playsound <sound>` | `world-commands` | yes | 9 | L | M |
| `playsound <sound> ambient` | none | yes | 371 | L | M |
| `playsound <sound> ambient <targets>` | none | yes | 371 | L | M |
| `playsound <sound> ambient <targets> <pos>` | `world-commands` | yes | 371 | L | M |
| `playsound <sound> ambient <targets> <pos> <volume>` | none | yes | 371 | L | M |
| `playsound <sound> ambient <targets> <pos> <volume> <pitch>` | none | yes | 371 | L | M |
| `playsound <sound> ambient <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 371 | L | M |
| `playsound <sound> block` | none | yes | 9154 | L | M |
| `playsound <sound> block <targets>` | none | yes | 9154 | L | M |
| `playsound <sound> block <targets> <pos>` | none | yes | 9154 | L | M |
| `playsound <sound> block <targets> <pos> <volume>` | none | yes | 9154 | L | M |
| `playsound <sound> block <targets> <pos> <volume> <pitch>` | `world-commands` | yes | 9154 | L | M |
| `playsound <sound> block <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 9154 | L | M |
| `playsound <sound> hostile` | none | yes | 43 | L | M |
| `playsound <sound> hostile <targets>` | none | yes | 43 | L | M |
| `playsound <sound> hostile <targets> <pos>` | none | yes | 43 | L | M |
| `playsound <sound> hostile <targets> <pos> <volume>` | none | yes | 43 | L | M |
| `playsound <sound> hostile <targets> <pos> <volume> <pitch>` | none | yes | 43 | L | M |
| `playsound <sound> hostile <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 43 | L | M |
| `playsound <sound> master` | none | no | 22 | L | M |
| `playsound <sound> master <targets>` | none | no | 22 | L | M |
| `playsound <sound> master <targets> <pos>` | none | no | 22 | L | M |
| `playsound <sound> master <targets> <pos> <volume>` | none | no | 22 | L | M |
| `playsound <sound> master <targets> <pos> <volume> <pitch>` | none | no | 22 | L | M |
| `playsound <sound> master <targets> <pos> <volume> <pitch> <minVolume>` | none | no | 22 | L | M |
| `playsound <sound> music` | none | yes | 35 | L | M |
| `playsound <sound> music <targets>` | none | yes | 35 | L | M |
| `playsound <sound> music <targets> <pos>` | none | yes | 35 | L | M |
| `playsound <sound> music <targets> <pos> <volume>` | none | yes | 35 | L | M |
| `playsound <sound> music <targets> <pos> <volume> <pitch>` | none | yes | 35 | L | M |
| `playsound <sound> music <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 35 | L | M |
| `playsound <sound> neutral` | none | yes | 42 | L | M |
| `playsound <sound> neutral <targets>` | none | yes | 42 | L | M |
| `playsound <sound> neutral <targets> <pos>` | `world-commands` | yes | 42 | L | M |
| `playsound <sound> neutral <targets> <pos> <volume>` | none | yes | 42 | L | M |
| `playsound <sound> neutral <targets> <pos> <volume> <pitch>` | none | yes | 42 | L | M |
| `playsound <sound> neutral <targets> <pos> <volume> <pitch> <minVolume>` | `world-commands` | yes | 42 | L | M |
| `playsound <sound> player` | none | yes | 12186 | L | M |
| `playsound <sound> player <targets>` | none | yes | 12186 | L | M |
| `playsound <sound> player <targets> <pos>` | none | yes | 12186 | L | M |
| `playsound <sound> player <targets> <pos> <volume>` | none | yes | 12186 | L | M |
| `playsound <sound> player <targets> <pos> <volume> <pitch>` | none | yes | 12186 | L | M |
| `playsound <sound> player <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 12186 | L | M |
| `playsound <sound> record` | none | yes | 498 | L | M |
| `playsound <sound> record <targets>` | none | yes | 498 | L | M |
| `playsound <sound> record <targets> <pos>` | none | yes | 498 | L | M |
| `playsound <sound> record <targets> <pos> <volume>` | none | yes | 498 | L | M |
| `playsound <sound> record <targets> <pos> <volume> <pitch>` | none | yes | 498 | L | M |
| `playsound <sound> record <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 498 | L | M |
| `playsound <sound> ui` | none | no | 12 | L | M |
| `playsound <sound> ui <targets>` | none | no | 12 | L | M |
| `playsound <sound> ui <targets> <pos>` | none | no | 12 | L | M |
| `playsound <sound> ui <targets> <pos> <volume>` | none | no | 12 | L | M |
| `playsound <sound> ui <targets> <pos> <volume> <pitch>` | none | no | 12 | L | M |
| `playsound <sound> ui <targets> <pos> <volume> <pitch> <minVolume>` | `world-commands` | no | 12 | L | M |
| `playsound <sound> voice` | none | yes | 17 | L | M |
| `playsound <sound> voice <targets>` | none | yes | 17 | L | M |
| `playsound <sound> voice <targets> <pos>` | none | yes | 17 | L | M |
| `playsound <sound> voice <targets> <pos> <volume>` | none | yes | 17 | L | M |
| `playsound <sound> voice <targets> <pos> <volume> <pitch>` | none | yes | 17 | L | M |
| `playsound <sound> voice <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 17 | L | M |
| `playsound <sound> weather` | none | yes | 205 | L | M |
| `playsound <sound> weather <targets>` | none | yes | 205 | L | M |
| `playsound <sound> weather <targets> <pos>` | none | yes | 205 | L | M |
| `playsound <sound> weather <targets> <pos> <volume>` | none | yes | 205 | L | M |
| `playsound <sound> weather <targets> <pos> <volume> <pitch>` | none | yes | 205 | L | M |
| `playsound <sound> weather <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 205 | L | M |
| `posteffect add <targets> <posteffect>` | `world-commands` | yes | 3249 | L | M |
| `posteffect clear <targets>` | `world-commands` | yes | 856 | L | M |
| `posteffect list <target>` | `world-commands` | yes | 5337 | L | M |
| `posteffect remove <targets> <posteffect>` | `world-commands` | yes | 1802 | L | M |
| `random reset *` | `random-reset`, `random-sequences` | yes | 162 | L | M |
| `random reset * <seed>` | `random-reset` | yes | 162 | L | M |
| `random reset * <seed> <includeWorldSeed>` | `random-reset` | yes | 162 | L | M |
| `random reset * <seed> <includeWorldSeed> <includeSequenceId>` | `random-reset`, `random-sequences` | yes | 162 | L | M |
| `random reset <sequence>` | `random-reset`, `random-sequences` | yes | 162 | L | M |
| `random reset <sequence> <seed>` | `random-reset`, `random-sequences` | yes | 162 | L | M |
| `random reset <sequence> <seed> <includeWorldSeed>` | `random-reset`, `random-sequences` | yes | 162 | L | M |
| `random reset <sequence> <seed> <includeWorldSeed> <includeSequenceId>` | `random-reset`, `random-sequences` | yes | 162 | L | M |
| `random roll <range>` | `talk`, `talk-mate` | yes | 505 | L | M |
| `random roll <range> <sequence>` | `random-reset`, `random-sequences` | yes | 505 | L | M |
| `random value <range>` | `talk`, `talk-mate`, `select` +5 | yes | 6861 | L | M |
| `random value <range> <sequence>` | `random-reset`, `random-sequences` | yes | 6861 | L | M |
| `recipe give <targets> *` | `world-commands` | yes | 257 | L | M |
| `recipe give <targets> <recipe>` | `limited-crafting`, `adv-tags`, `picks` +3 | yes | 257 | L | M |
| `recipe take <targets> *` | `limited-crafting`, `world-commands` | yes | 2877 | L | M |
| `recipe take <targets> <recipe>` | `suggest-registries`, `world-commands` | yes | 2877 | L | M |
| `reload` | `select`, `select-mate`, `pack-fresh` +4 | yes | 139 | L | M |
| `return fail` | `select`, `select-mate` | yes | 2503 | L | M |
| `return run → a command` | `select`, `select-mate`, `world-commands` | yes | 1166 | L | M |
| `return <value>` | `select`, `select-mate` | yes | 41669 | L | M |
| `ride <target> dismount` | `vehicle-swings`, `vehicle-swings-mate`, `piston-collide` +51 | yes | 61 | L | M |
| `ride <target> mount <vehicle>` | `piston-collide`, `markers`, `rider-effects` +77 | yes | 104 | L | M |
| `rotate <target> facing entity <facingEntity>` | none | yes | 5258 | L | M |
| `rotate <target> facing entity <facingEntity> <facingAnchor>` | `world-commands` | yes | 5258 | L | M |
| `rotate <target> facing <facingLocation>` | `world-commands`, `mob-glide` | yes | 870 | L | M |
| `rotate <target> <rotation>` | `dragon-part-commands`, `world-commands` | yes | 32 | L | M |
| `save-all` | `ore-unsaved`, `world-commands`, `shriek-unsaved` +2 | no | 0 | H | M |
| `save-all flush` | `world-commands`, `poi-unloaded`, `hidden-tracking` +1 | yes | 149 | L | M |
| `save-off` | `packed-reads`, `world-commands` | no | 0 | H | M |
| `save-on` | `packed-reads`, `world-commands` | no | 0 | H | M |
| `say <message>` | `score-compare`, `item-functions`, `markers` +21 | yes | 286 | L | M |
| `schedule clear <function>` | `select`, `select-mate` | yes | 856 | L | M |
| `schedule function <function> <time>` | `select`, `select-mate` | yes | 509 | L | M |
| `schedule function <function> <time> append` | `select`, `select-mate` | yes | 35 | L | M |
| `schedule function <function> <time> replace` | none | yes | 146 | L | M |
| `scoreboard objectives add <objective> <criteria>` | `score-compare`, `enchant-asks`, `book-resolve` +24 | yes | 3249 | L | M |
| `scoreboard objectives add <objective> <criteria> <displayName>` | `select`, `select-mate` | yes | 3249 | L | M |
| `scoreboard objectives list` | `select`, `select-mate` | yes | 5337 | L | M |
| `scoreboard objectives modify <objective> displayautoupdate <value>` | `select`, `select-mate`, `death-score` | yes | 3 | L | M |
| `scoreboard objectives modify <objective> displayname <displayName>` | `select`, `select-mate` | yes | 4 | L | M |
| `scoreboard objectives modify <objective> numberformat` | none | yes | 6 | L | M |
| `scoreboard objectives modify <objective> numberformat blank` | none | yes | 40 | L | M |
| `scoreboard objectives modify <objective> numberformat fixed <contents>` | none | yes | 332 | L | M |
| `scoreboard objectives modify <objective> numberformat styled <style>` | `select`, `select-mate` | yes | 30 | L | M |
| `scoreboard objectives modify <objective> rendertype hearts` | `select`, `select-mate` | yes | 59 | L | M |
| `scoreboard objectives modify <objective> rendertype integer` | none | no | 108 | L | M |
| `scoreboard objectives remove <objective>` | `suggest-ties`, `select`, `select-mate` +4 | yes | 1802 | L | M |
| `scoreboard objectives setdisplay <slot>` | `select`, `select-mate` | yes | 4 | L | M |
| `scoreboard objectives setdisplay <slot> <objective>` | `command-blocks`, `farm-16`, `bred-away` +4 | yes | 4 | L | M |
| `scoreboard players add <targets> <objective> <score>` | `select`, `select-mate`, `entity-commands` | yes | 3249 | L | M |
| `scoreboard players display name <targets> <objective>` | none | yes | 9174 | L | M |
| `scoreboard players display name <targets> <objective> <name>` | `select`, `select-mate` | yes | 9174 | L | M |
| `scoreboard players display numberformat <targets> <objective>` | none | yes | 6 | L | M |
| `scoreboard players display numberformat <targets> <objective> blank` | none | yes | 40 | L | M |
| `scoreboard players display numberformat <targets> <objective> fixed <contents>` | `select`, `select-mate` | yes | 332 | L | M |
| `scoreboard players display numberformat <targets> <objective> styled <style>` | none | yes | 30 | L | M |
| `scoreboard players enable <targets> <objective>` | `select`, `select-mate` | yes | 63 | L | M |
| `scoreboard players get <target> <objective>` | `score-compare`, `command-blocks`, `bred-away` +11 | yes | 1131 | L | M |
| `scoreboard players list` | `select`, `select-mate`, `entity-commands` +1 | yes | 5337 | L | M |
| `scoreboard players list <target>` | `select`, `select-mate`, `entity-commands` +2 | yes | 5337 | L | M |
| `scoreboard players operation <targets> <targetObjective> <operation> <source> <sourceObjective>` | `select`, `select-mate` | yes | 215 | L | M |
| `scoreboard players remove <targets> <objective> <score>` | `select`, `select-mate` | yes | 1802 | L | M |
| `scoreboard players reset <targets>` | `select`, `select-mate`, `store-orphans` | yes | 162 | L | M |
| `scoreboard players reset <targets> <objective>` | `select`, `select-mate` | yes | 162 | L | M |
| `scoreboard players set <targets> <objective> <score>` | `score-compare`, `enchant-asks`, `book-resolve` +13 | yes | 3171 | L | M |
| `seed` | `world-commands` | yes | 1582 | L | M |
| `setblock <pos> <block>` | `eaten`, `sculk-eaten`, `rocket-portal` +624 | yes | 15 | L | M |
| `setblock <pos> <block> destroy` | `mushroom-blocks`, `nether-vines`, `menu-destroy` +17 | yes | 46 | L | M |
| `setblock <pos> <block> keep` | `select`, `select-mate` | yes | 755 | L | M |
| `setblock <pos> <block> replace` | `lectern-take`, `lectern-menu` | yes | 146 | L | M |
| `setblock <pos> <block> strict` | `select`, `select-mate` | yes | 100 | L | M |
| `setidletimeout <minutes>` | `world-commands` | yes | 8 | L | M |
| `setworldspawn` | `world-commands` | yes | 5 | L | M |
| `setworldspawn <pos>` | `world-commands`, `cal1495-respawn-shulker`, `cal1495-respawn-shulker-mate` | yes | 5 | L | M |
| `setworldspawn <pos> <rotation>` | `end-portal-within`, `world-commands`, `end-exit-within` +1 | yes | 5 | L | M |
| `spawnpoint` | `select`, `select-mate` | yes | 7 | L | M |
| `spawnpoint <targets>` | `select`, `select-mate` | yes | 7 | L | M |
| `spawnpoint <targets> <pos>` | `death-gone`, `death-creeper`, `death-names` +26 | yes | 7 | L | M |
| `spawnpoint <targets> <pos> <rotation>` | `select`, `select-mate` | yes | 7 | L | M |
| `spectate` | `dragon-part-commands`, `world-commands` | yes | 10 | L | M |
| `spectate <target>` | `dragon-part-commands`, `world-commands` | yes | 10 | L | M |
| `spectate <target> <player>` | `spectator-portals`, `movement-pair-29`, `movement-pair-29-mate` | yes | 10 | L | M |
| `spreadplayers <center> <spreadDistance> <maxRange> <respectTeams> <targets>` | `world-commands` | yes | 15 | L | M |
| `spreadplayers <center> <spreadDistance> <maxRange> under <maxHeight> <respectTeams> <targets>` | `world-commands` | yes | 789 | L | M |
| `stop` | `armadillo`, `swim`, `glide` +1 | yes | 407 | L | M |
| `stopsound <targets>` | `world-commands` | yes | 10 | L | M |
| `stopsound <targets> * <sound>` | `world-commands` | yes | 10 | L | M |
| `stopsound <targets> ambient` | none | yes | 371 | L | M |
| `stopsound <targets> ambient <sound>` | none | yes | 371 | L | M |
| `stopsound <targets> block` | `world-commands` | yes | 9154 | L | M |
| `stopsound <targets> block <sound>` | none | yes | 9154 | L | M |
| `stopsound <targets> hostile` | none | yes | 43 | L | M |
| `stopsound <targets> hostile <sound>` | none | yes | 43 | L | M |
| `stopsound <targets> master` | none | no | 22 | L | M |
| `stopsound <targets> master <sound>` | none | no | 22 | L | M |
| `stopsound <targets> music` | none | yes | 35 | L | M |
| `stopsound <targets> music <sound>` | none | yes | 35 | L | M |
| `stopsound <targets> neutral` | none | yes | 42 | L | M |
| `stopsound <targets> neutral <sound>` | none | yes | 42 | L | M |
| `stopsound <targets> player` | none | yes | 12186 | L | M |
| `stopsound <targets> player <sound>` | none | yes | 12186 | L | M |
| `stopsound <targets> record` | none | yes | 498 | L | M |
| `stopsound <targets> record <sound>` | `world-commands` | yes | 498 | L | M |
| `stopsound <targets> ui` | none | no | 12 | L | M |
| `stopsound <targets> ui <sound>` | none | no | 12 | L | M |
| `stopsound <targets> voice` | none | yes | 17 | L | M |
| `stopsound <targets> voice <sound>` | none | yes | 17 | L | M |
| `stopsound <targets> weather` | none | yes | 205 | L | M |
| `stopsound <targets> weather <sound>` | none | yes | 205 | L | M |
| `stopwatch create <id>` | `world-commands` | yes | 307 | L | M |
| `stopwatch query <id>` | `world-commands` | yes | 154 | L | M |
| `stopwatch query <id> <scale>` | none | yes | 154 | L | M |
| `stopwatch remove <id>` | `world-commands` | yes | 1802 | L | M |
| `stopwatch restart <id>` | `world-commands` | yes | 433 | L | M |
| `summon <entity>` | `select`, `select-mate`, `break-events` +1 | yes | 48 | L | M |
| `summon <entity> <pos>` | `rod-hooks`, `spawner-eggs`, `vehicle-swings` +335 | yes | 48 | L | M |
| `summon <entity> <pos> <nbt>` | `requeue-moves`, `requeue`, `cure` +830 | yes | 48 | L | M |
| `swing` | `world-commands` | yes | 95 | L | M |
| `swing <targets>` | `world-commands` | yes | 95 | L | M |
| `swing <targets> mainhand` | none | no | 49 | L | M |
| `swing <targets> mainhand <animation>` | `world-commands` | no | 49 | L | M |
| `swing <targets> mainhand <animation> <duration>` | `world-commands` | no | 49 | L | M |
| `swing <targets> offhand` | none | yes | 74 | L | M |
| `swing <targets> offhand <animation>` | none | yes | 74 | L | M |
| `swing <targets> offhand <animation> <duration>` | `world-commands` | yes | 74 | L | M |
| `tag <targets> add <name>` | `enchant-asks`, `dragon-part-commands`, `dragon-part-ride` +8 | yes | 3249 | L | M |
| `tag <targets> list` | `dragon-part-commands`, `entity-tags`, `entity-nbt` +1 | yes | 5337 | L | M |
| `tag <targets> remove <name>` | `dragon-part-commands`, `suggest-ties`, `entity-tags` +1 | yes | 1802 | L | M |
| `team add <team>` | `sweep-pets`, `puffer-team`, `blast-teams` +21 | yes | 3249 | L | M |
| `team add <team> <displayName>` | `world-commands` | yes | 3249 | L | M |
| `team empty <team>` | `world-commands` | yes | 1351 | L | M |
| `team join <team>` | `world-commands` | yes | 357 | L | M |
| `team join <team> <members>` | `sweep-pets`, `puffer-team`, `blast-teams` +23 | yes | 357 | L | M |
| `team leave <members>` | `puffer-team`, `select`, `select-mate` +4 | yes | 117 | L | M |
| `team list` | `world-commands` | yes | 5337 | L | M |
| `team list <team>` | `world-commands`, `team-case`, `team-case-mate` | yes | 5337 | L | M |
| `team modify <team> collisionRule always` | none | yes | 237 | L | M |
| `team modify <team> collisionRule never` | `cart-teams`, `new-cart-teams` | yes | 569 | L | M |
| `team modify <team> collisionRule pushOtherTeams` | none | no | 4 | L | M |
| `team modify <team> collisionRule pushOwnTeam` | `world-commands`, `cart-teams`, `new-cart-teams` | yes | 4 | L | M |
| `team modify <team> color reset` | `world-commands` | yes | 162 | L | M |
| `team modify <team> color <value>` | `kill-name`, `world-commands`, `mob-waypoint-teams` +4 | yes | 603 | L | M |
| `team modify <team> deathMessageVisibility always` | none | yes | 237 | L | M |
| `team modify <team> deathMessageVisibility hideForOtherTeams` | none | yes | 6 | L | M |
| `team modify <team> deathMessageVisibility hideForOwnTeam` | none | no | 6 | L | M |
| `team modify <team> deathMessageVisibility never` | `world-commands` | yes | 569 | L | M |
| `team modify <team> displayName <displayName>` | `world-commands` | yes | 13 | L | M |
| `team modify <team> friendlyFire <allowed>` | `puffer-team`, `blast-teams`, `team-allies` +2 | yes | 2 | M | M |
| `team modify <team> nametagVisibility always` | none | yes | 237 | L | M |
| `team modify <team> nametagVisibility hideForOtherTeams` | `world-commands` | yes | 6 | L | M |
| `team modify <team> nametagVisibility hideForOwnTeam` | none | no | 6 | L | M |
| `team modify <team> nametagVisibility never` | none | yes | 569 | L | M |
| `team modify <team> prefix <prefix>` | `kill-name`, `world-commands`, `wither-heads` | yes | 146 | L | M |
| `team modify <team> seeFriendlyInvisibles <allowed>` | `world-commands` | yes | 6 | L | M |
| `team modify <team> suffix <suffix>` | `world-commands` | yes | 72 | L | M |
| `team remove <team>` | `world-commands`, `cal1439-pair`, `cal1439-pair-mate` | yes | 1802 | L | M |
| `teammsg <message>` | `talk`, `talk-mate`, `select` +1 | yes | 7 | L | M |
| `teleport <destination>` | `select`, `select-mate` | yes | 219 | L | M |
| `teleport <location>` | `select`, `select-mate`, `entity-tp` | yes | 219 | L | M |
| `teleport <targets> <destination>` | `bundle-containers`, `bundles`, `select` +5 | yes | 219 | L | M |
| `teleport <targets> <location>` | `requeue-moves`, `requeue`, `rocket-portal` +236 | yes | 219 | L | M |
| `teleport <targets> <location> facing entity <facingEntity>` | `select`, `select-mate` | yes | 5258 | L | M |
| `teleport <targets> <location> facing entity <facingEntity> <facingAnchor>` | `select`, `select-mate`, `entity-commands` +1 | yes | 5258 | L | M |
| `teleport <targets> <location> facing <facingLocation>` | `select`, `select-mate`, `entity-tp` +1 | yes | 870 | L | M |
| `teleport <targets> <location> <rotation>` | `multiface-faces`, `adventure-checks`, `arrow-thorns` +306 | yes | 219 | L | M |
| `tell → msg` | `talk`, `talk-mate` | yes | 155 | L | M |
| `tellraw <targets> <message>` | `bastion-placed`, `trial-placed`, `thunder` +9 | yes | 8 | L | M |
| `test clearall` | `place-commands` | no | 3 | L | M |
| `test clearall <radius>` | `place-commands` | no | 3 | L | M |
| `test clearthat` | `place-commands` | no | 3 | L | M |
| `test clearthese` | `place-commands` | no | 3 | L | M |
| `test create <id>` | `place-commands` | yes | 307 | L | M |
| `test create <id> <width>` | `place-commands` | yes | 307 | L | M |
| `test create <id> <width> <height> <depth>` | none | yes | 307 | L | M |
| `test locate <tests>` | `place-commands`, `test-suggestions` | yes | 87 | L | M |
| `test pos` | `place-commands` | yes | 4558 | L | M |
| `test pos <var>` | none | yes | 4558 | L | M |
| `test resetclosest` | `place-commands` | no | 3 | L | M |
| `test resetthat` | none | no | 3 | L | M |
| `test resetthese` | `place-commands` | no | 3 | L | M |
| `test run <tests>` | `place-commands` | yes | 1166 | L | M |
| `test run <tests> <numberOfTimes>` | `place-commands` | yes | 1166 | L | M |
| `test run <tests> <numberOfTimes> <untilFailed>` | none | yes | 1166 | L | M |
| `test run <tests> <numberOfTimes> <untilFailed> <rotationSteps>` | `place-commands` | yes | 1166 | L | M |
| `test run <tests> <numberOfTimes> <untilFailed> <rotationSteps> <testsPerRow>` | none | yes | 1166 | L | M |
| `test runclosest` | `place-commands` | yes | 3 | L | M |
| `test runclosest <numberOfTimes>` | none | yes | 3 | L | M |
| `test runclosest <numberOfTimes> <untilFailed>` | none | yes | 3 | L | M |
| `test runfailed` | `place-commands` | yes | 3 | L | M |
| `test runfailed <numberOfTimes>` | none | yes | 3 | L | M |
| `test runfailed <numberOfTimes> <untilFailed>` | none | yes | 3 | L | M |
| `test runfailed <numberOfTimes> <untilFailed> <rotationSteps>` | none | yes | 3 | L | M |
| `test runfailed <numberOfTimes> <untilFailed> <rotationSteps> <testsPerRow>` | `place-commands` | yes | 3 | L | M |
| `test runfailed <onlyRequiredTests>` | none | yes | 3 | L | M |
| `test runfailed <onlyRequiredTests> <numberOfTimes>` | none | yes | 3 | L | M |
| `test runfailed <onlyRequiredTests> <numberOfTimes> <untilFailed>` | none | yes | 3 | L | M |
| `test runfailed <onlyRequiredTests> <numberOfTimes> <untilFailed> <rotationSteps>` | none | yes | 3 | L | M |
| `test runfailed <onlyRequiredTests> <numberOfTimes> <untilFailed> <rotationSteps> <testsPerRow>` | none | yes | 3 | L | M |
| `test runmultiple <tests>` | `test-suggestions` | yes | 5 | L | M |
| `test runmultiple <tests> <amount>` | `place-commands` | yes | 5 | L | M |
| `test runthat` | none | no | 3 | L | M |
| `test runthat <numberOfTimes>` | none | no | 3 | L | M |
| `test runthat <numberOfTimes> <untilFailed>` | none | no | 3 | L | M |
| `test runthese` | none | no | 3 | L | M |
| `test runthese <numberOfTimes>` | none | no | 3 | L | M |
| `test runthese <numberOfTimes> <untilFailed>` | none | no | 3 | L | M |
| `test stop` | `place-commands` | yes | 407 | L | M |
| `test verify <tests>` | `test-suggestions` | no | 29 | L | M |
| `tick freeze` | `world-commands` | yes | 73 | L | M |
| `tick query` | none | yes | 154 | L | M |
| `tick rate <rate>` | `world-commands` | yes | 134 | L | M |
| `tick sprint stop` | `world-commands` | yes | 407 | L | M |
| `tick sprint <time>` | none | yes | 87 | L | M |
| `tick step` | `world-commands` | yes | 981 | L | M |
| `tick step stop` | `world-commands` | yes | 407 | L | M |
| `tick step <time>` | `world-commands` | yes | 981 | L | M |
| `tick unfreeze` | `world-commands` | yes | 3 | L | M |
| `time add <time>` | `select`, `select-mate`, `moon-biome` | yes | 3249 | L | M |
| `time of <clock> add <time>` | none | yes | 3249 | L | M |
| `time of <clock> pause` | none | yes | 30 | L | M |
| `time of <clock> query time` | `select`, `select-mate` | yes | 1434 | L | M |
| `time of <clock> query <timeline>` | `select`, `select-mate` | yes | 154 | L | M |
| `time of <clock> query <timeline> repetition` | none | no | 8 | L | M |
| `time of <clock> rate <rate>` | none | yes | 134 | L | M |
| `time of <clock> resume` | none | yes | 33 | L | M |
| `time of <clock> set <time>` | `select`, `select-mate` | yes | 3171 | L | M |
| `time of <clock> set <timemarker>` | none | yes | 3171 | L | M |
| `time pause` | `select`, `select-mate` | yes | 30 | L | M |
| `time query gametime` | `select`, `select-mate`, `world-commands` | no | 4 | L | M |
| `time query time` | `select`, `select-mate` | yes | 1434 | L | M |
| `time query <timeline>` | `preset-debug`, `select`, `select-mate` | yes | 154 | L | M |
| `time query <timeline> repetition` | `select`, `select-mate` | no | 8 | L | M |
| `time rate <rate>` | `select`, `select-mate` | yes | 134 | L | M |
| `time resume` | `select`, `select-mate` | yes | 33 | L | M |
| `time set <time>` | `cure`, `cure-kept`, `fox-eat` +609 | yes | 3171 | L | M |
| `time set <timemarker>` | none | yes | 3171 | L | M |
| `title <targets> actionbar <title>` | `select`, `select-mate` | yes | 3 | L | M |
| `title <targets> clear` | `select`, `select-mate` | yes | 856 | L | M |
| `title <targets> reset` | `select`, `select-mate` | yes | 162 | L | M |
| `title <targets> subtitle <title>` | `select`, `select-mate` | yes | 5 | L | M |
| `title <targets> times <fadeIn> <stay> <fadeOut>` | `select`, `select-mate` | yes | 366 | L | M |
| `title <targets> title <title>` | `select`, `select-mate` | yes | 183 | L | M |
| `tm → teammsg` | `select`, `select-mate` | no | 12 | L | M |
| `tp → teleport` | `requeue-moves`, `requeue`, `rocket-portal` +510 | yes | 199 | L | M |
| `transfer <hostname>` | none | yes | 94 | L | M |
| `transfer <hostname> <port>` | none | yes | 94 | L | M |
| `transfer <hostname> <port> <players>` | `world-commands` | yes | 94 | L | M |
| `trigger <objective>` | `talk`, `talk-mate`, `select` +1 | yes | 236 | L | M |
| `trigger <objective> add <value>` | none | yes | 3249 | L | M |
| `trigger <objective> set <value>` | none | yes | 3171 | L | M |
| `version` | none | yes | 441 | L | M |
| `w → msg` | none | no | 4223 | L | M |
| `waypoint list` | `mob-waypoints`, `world-commands` | yes | 5337 | L | M |
| `waypoint modify <waypoint> color <color>` | `mob-waypoints`, `dragon-part-commands`, `world-commands` | yes | 603 | L | M |
| `waypoint modify <waypoint> color hex <color>` | `world-commands` | no | 121 | L | M |
| `waypoint modify <waypoint> color reset` | none | yes | 162 | L | M |
| `waypoint modify <waypoint> style reset` | `world-commands` | yes | 162 | L | M |
| `waypoint modify <waypoint> style set <style>` | `world-commands` | yes | 3171 | L | M |
| `weather clear` | `talk`, `talk-mate`, `snow-ice` +12 | yes | 856 | L | M |
| `weather clear <duration>` | `fire-spread`, `weather-cycle`, `cal1480-animals-golem` | yes | 856 | L | M |
| `weather rain` | `item-functions` | yes | 182 | L | M |
| `weather rain <duration>` | `snow-ice`, `weather-cycle`, `select` +5 | yes | 182 | L | M |
| `weather thunder` | none | yes | 131 | L | M |
| `weather thunder <duration>` | `weather-cycle`, `thunder`, `channeling-top` +5 | yes | 131 | L | M |
| `whitelist add <targets>` | `world-commands` | yes | 3249 | L | M |
| `whitelist list` | `world-commands`, `list-reads` | yes | 5337 | L | M |
| `whitelist off` | `world-commands` | yes | 1649 | L | M |
| `whitelist on` | `world-commands` | yes | 5584 | L | M |
| `whitelist reload` | `world-commands` | yes | 139 | L | M |
| `whitelist remove <targets>` | `world-commands`, `list-reads` | yes | 1802 | L | M |
| `worldborder add <distance>` | none | yes | 3249 | L | M |
| `worldborder add <distance> <time>` | `border-hurt`, `world-commands` | yes | 3249 | L | M |
| `worldborder center <pos>` | `border-hurt`, `border-paths`, `border-walls` +7 | yes | 474 | L | M |
| `worldborder damage amount <damagePerBlock>` | `border-hurt`, `world-commands` | yes | 840 | L | M |
| `worldborder damage buffer <distance>` | `border-hurt`, `world-commands` | yes | 186 | L | M |
| `worldborder get` | `border-hurt`, `world-commands` | yes | 1131 | L | M |
| `worldborder set <distance>` | `border-hurt`, `shulker-border`, `charge-blocks` +9 | yes | 3171 | L | M |
| `worldborder set <distance> <time>` | `border-hurt` | yes | 3171 | L | M |
| `worldborder warning distance <distance>` | `border-hurt`, `world-commands` | yes | 697 | L | M |
| `worldborder warning time <time>` | `world-commands` | yes | 1434 | L | M |
| `xp → experience` | `catalyst-unliving`, `enchanting`, `anvil` +10 | yes | 89 | L | M |
