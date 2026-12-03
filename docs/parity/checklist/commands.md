# Commands

[Checklist](../checklist.md)

| Command | Sessions | coverage.md | Calcite | Differs | Seen |
|---|---|---|---|---|---|
| `advancement grant <targets> everything` | none | yes | 50 | L | M |
| `advancement grant <targets> from <advancement>` | `world-commands` | yes | 6190 | L | M |
| `advancement grant <targets> only <advancement>` | `world-commands`, `loot-predicates` | yes | 1114 | L | M |
| `advancement grant <targets> only <advancement> <criterion>` | `world-commands` | yes | 1114 | L | M |
| `advancement grant <targets> through <advancement>` | `world-commands` | yes | 559 | L | M |
| `advancement grant <targets> until <advancement>` | none | no | 240 | L | M |
| `advancement revoke <targets> everything` | `world-commands` | yes | 50 | L | M |
| `advancement revoke <targets> from <advancement>` | none | yes | 6190 | L | M |
| `advancement revoke <targets> only <advancement>` | none | yes | 1114 | L | M |
| `advancement revoke <targets> only <advancement> <criterion>` | `world-commands` | yes | 1114 | L | M |
| `advancement revoke <targets> through <advancement>` | none | yes | 559 | L | M |
| `advancement revoke <targets> until <advancement>` | `world-commands` | no | 240 | L | M |
| `attribute <target> <attribute> base get` | none | yes | 851 | L | M |
| `attribute <target> <attribute> base get <scale>` | `world-commands` | yes | 851 | L | M |
| `attribute <target> <attribute> base reset` | `world-commands` | yes | 133 | L | M |
| `attribute <target> <attribute> base set <value>` | `mob-waypoints`, `shulker-scale`, `world-commands` | yes | 2694 | L | M |
| `attribute <target> <attribute> get` | `world-commands` | yes | 851 | L | M |
| `attribute <target> <attribute> get <scale>` | none | yes | 851 | L | M |
| `attribute <target> <attribute> modifier add <id> <value> add_multiplied_base` | none | no | 11 | L | M |
| `attribute <target> <attribute> modifier add <id> <value> add_multiplied_total` | none | no | 10 | L | M |
| `attribute <target> <attribute> modifier add <id> <value> add_value` | `world-commands` | no | 12 | L | M |
| `attribute <target> <attribute> modifier remove <id>` | `world-commands` | yes | 1400 | L | M |
| `attribute <target> <attribute> modifier value get <id>` | `world-commands` | yes | 851 | L | M |
| `attribute <target> <attribute> modifier value get <id> <scale>` | `world-commands` | yes | 851 | L | M |
| `ban <targets>` | `world-commands` | yes | 73 | L | M |
| `ban <targets> <reason>` | `world-commands` | yes | 73 | L | M |
| `ban-ip <target>` | `world-commands` | no | 0 | H | M |
| `ban-ip <target> <reason>` | `world-commands` | no | 0 | H | M |
| `banlist` | `world-commands` | yes | 29 | L | M |
| `banlist ips` | `world-commands` | yes | 18 | L | M |
| `banlist players` | `world-commands` | yes | 2222 | L | M |
| `bossbar add <id> <name>` | `bossbar-styles`, `bossbars`, `bossbars-mate` | yes | 1932 | L | M |
| `bossbar get <id> max` | `bossbars`, `bossbars-mate` | yes | 1815 | L | M |
| `bossbar get <id> players` | `bossbars`, `bossbars-mate` | yes | 2222 | L | M |
| `bossbar get <id> value` | `bossbars`, `bossbars-mate` | yes | 5326 | L | M |
| `bossbar get <id> visible` | `bossbars`, `bossbars-mate` | no | 150 | L | M |
| `bossbar list` | `bossbars`, `bossbars-mate` | yes | 3738 | L | M |
| `bossbar remove <id>` | `bossbar-styles`, `bossbars`, `bossbars-mate` | yes | 1400 | L | M |
| `bossbar set <id> color blue` | none | yes | 75 | L | M |
| `bossbar set <id> color green` | none | no | 59 | L | M |
| `bossbar set <id> color pink` | none | yes | 16 | L | M |
| `bossbar set <id> color purple` | `bossbars`, `bossbars-mate` | no | 14 | L | M |
| `bossbar set <id> color red` | none | yes | 139 | L | M |
| `bossbar set <id> color white` | none | yes | 114 | L | M |
| `bossbar set <id> color yellow` | none | no | 31 | L | M |
| `bossbar set <id> max <max>` | `bossbars`, `bossbars-mate` | yes | 1815 | L | M |
| `bossbar set <id> name <name>` | `bossbars`, `bossbars-mate` | yes | 7925 | L | M |
| `bossbar set <id> players` | `bossbars`, `bossbars-mate` | yes | 2222 | L | M |
| `bossbar set <id> players <targets>` | `bossbar-styles`, `bossbars`, `bossbars-mate` | yes | 2222 | L | M |
| `bossbar set <id> style notched_10` | `bossbar-styles` | no | 2 | M | M |
| `bossbar set <id> style notched_12` | `bossbar-styles` | no | 2 | M | M |
| `bossbar set <id> style notched_20` | `bossbar-styles` | no | 2 | M | M |
| `bossbar set <id> style notched_6` | `bossbar-styles`, `bossbars`, `bossbars-mate` | no | 2 | M | M |
| `bossbar set <id> style progress` | `bossbar-styles` | yes | 269 | L | M |
| `bossbar set <id> value <value>` | `bossbar-styles`, `bossbars`, `bossbars-mate` | yes | 5326 | L | M |
| `bossbar set <id> visible <visible>` | `bossbars`, `bossbars-mate` | no | 150 | L | M |
| `clear` | `clear` | yes | 522 | L | M |
| `clear <targets>` | `lectern-clicks`, `brute-kill`, `adv-tags` +4 | yes | 522 | L | M |
| `clear <targets> <item>` | `clear` | yes | 522 | L | M |
| `clear <targets> <item> <maxCount>` | `tadpoles`, `axolotl-breed`, `allays` +1 | yes | 522 | L | M |
| `clone <begin> <end> <destination>` | `preset-debug`, `world-commands` | yes | 24 | L | M |
| `clone <begin> <end> <destination> filtered <filter>` | `world-commands` | yes | 121 | L | M |
| `clone <begin> <end> <destination> filtered <filter> force` | none | yes | 97 | L | M |
| `clone <begin> <end> <destination> filtered <filter> move` | none | yes | 449 | L | M |
| `clone <begin> <end> <destination> filtered <filter> normal` | none | yes | 145 | L | M |
| `clone <begin> <end> <destination> masked` | none | yes | 28 | L | M |
| `clone <begin> <end> <destination> masked force` | none | yes | 97 | L | M |
| `clone <begin> <end> <destination> masked move` | `world-commands` | yes | 449 | L | M |
| `clone <begin> <end> <destination> masked normal` | none | yes | 145 | L | M |
| `clone <begin> <end> <destination> replace` | none | yes | 115 | L | M |
| `clone <begin> <end> <destination> replace force` | `world-commands` | yes | 97 | L | M |
| `clone <begin> <end> <destination> replace move` | none | yes | 449 | L | M |
| `clone <begin> <end> <destination> replace normal` | none | yes | 145 | L | M |
| `clone <begin> <end> <destination> strict` | none | yes | 92 | L | M |
| `clone <begin> <end> <destination> strict filtered <filter>` | none | yes | 121 | L | M |
| `clone <begin> <end> <destination> strict filtered <filter> force` | none | yes | 97 | L | M |
| `clone <begin> <end> <destination> strict filtered <filter> move` | none | yes | 449 | L | M |
| `clone <begin> <end> <destination> strict filtered <filter> normal` | none | yes | 145 | L | M |
| `clone <begin> <end> <destination> strict masked` | none | yes | 28 | L | M |
| `clone <begin> <end> <destination> strict masked force` | none | yes | 97 | L | M |
| `clone <begin> <end> <destination> strict masked move` | none | yes | 449 | L | M |
| `clone <begin> <end> <destination> strict masked normal` | none | yes | 145 | L | M |
| `clone <begin> <end> <destination> strict replace` | none | yes | 115 | L | M |
| `clone <begin> <end> <destination> strict replace force` | none | yes | 97 | L | M |
| `clone <begin> <end> <destination> strict replace move` | none | yes | 449 | L | M |
| `clone <begin> <end> <destination> strict replace normal` | none | yes | 145 | L | M |
| `clone <begin> <end> to <targetDimension> <destination>` | none | yes | 8743 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> filtered <filter>` | none | yes | 121 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> filtered <filter> force` | none | yes | 97 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> filtered <filter> move` | none | yes | 449 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> filtered <filter> normal` | none | yes | 145 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> masked` | none | yes | 28 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> masked force` | none | yes | 97 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> masked move` | none | yes | 449 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> masked normal` | none | yes | 145 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> replace` | none | yes | 115 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> replace force` | none | yes | 97 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> replace move` | none | yes | 449 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> replace normal` | none | yes | 145 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict` | none | yes | 92 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict filtered <filter>` | none | yes | 121 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict filtered <filter> force` | none | yes | 97 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict filtered <filter> move` | none | yes | 449 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict filtered <filter> normal` | none | yes | 145 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict masked` | none | yes | 28 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict masked force` | none | yes | 97 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict masked move` | none | yes | 449 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict masked normal` | none | yes | 145 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict replace` | none | yes | 115 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict replace force` | none | yes | 97 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict replace move` | none | yes | 449 | L | M |
| `clone <begin> <end> to <targetDimension> <destination> strict replace normal` | none | yes | 145 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination>` | `world-commands` | yes | 6190 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> filtered <filter>` | none | yes | 121 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> filtered <filter> force` | none | yes | 97 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> filtered <filter> move` | none | yes | 449 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> filtered <filter> normal` | none | yes | 145 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> masked` | none | yes | 28 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> masked force` | none | yes | 97 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> masked move` | none | yes | 449 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> masked normal` | none | yes | 145 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> replace` | none | yes | 115 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> replace force` | none | yes | 97 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> replace move` | none | yes | 449 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> replace normal` | none | yes | 145 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict` | none | yes | 92 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict filtered <filter>` | none | yes | 121 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict filtered <filter> force` | none | yes | 97 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict filtered <filter> move` | none | yes | 449 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict filtered <filter> normal` | none | yes | 145 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict masked` | none | yes | 28 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict masked force` | none | yes | 97 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict masked move` | none | yes | 449 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict masked normal` | none | yes | 145 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict replace` | none | yes | 115 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict replace force` | none | yes | 97 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict replace move` | none | yes | 449 | L | M |
| `clone from <sourceDimension> <begin> <end> <destination> strict replace normal` | none | yes | 145 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination>` | none | yes | 8743 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> filtered <filter>` | none | yes | 121 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> filtered <filter> force` | none | yes | 97 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> filtered <filter> move` | none | yes | 449 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> filtered <filter> normal` | none | yes | 145 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> masked` | none | yes | 28 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> masked force` | none | yes | 97 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> masked move` | none | yes | 449 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> masked normal` | none | yes | 145 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> replace` | none | yes | 115 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> replace force` | none | yes | 97 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> replace move` | none | yes | 449 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> replace normal` | none | yes | 145 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict` | none | yes | 92 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict filtered <filter>` | none | yes | 121 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict filtered <filter> force` | none | yes | 97 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict filtered <filter> move` | none | yes | 449 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict filtered <filter> normal` | none | yes | 145 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict masked` | none | yes | 28 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict masked force` | none | yes | 97 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict masked move` | none | yes | 449 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict masked normal` | none | yes | 145 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict replace` | none | yes | 115 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict replace force` | none | yes | 97 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict replace move` | none | yes | 449 | L | M |
| `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination> strict replace normal` | none | yes | 145 | L | M |
| `compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `compute block <computePos> float <provider> <scale>` | `world-commands` | yes | 557 | L | M |
| `compute block <computePos> integer <provider>` | `compute-env`, `world-commands` | no | 103 | L | M |
| `compute default float <provider>` | `compute-env`, `world-commands` | yes | 557 | L | M |
| `compute default float <provider> <scale>` | `compute-env`, `world-commands` | yes | 557 | L | M |
| `compute default integer <provider>` | `compute-env`, `world-commands` | no | 103 | L | M |
| `compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `compute entity <computeTarget> float <provider> <scale>` | none | yes | 557 | L | M |
| `compute entity <computeTarget> integer <provider>` | `world-commands` | no | 103 | L | M |
| `damage <target> <amount>` | `skeleton-horse-hurt`, `tick-order`, `entity-damage` +3 | yes | 1132 | L | M |
| `damage <target> <amount> <damageType>` | `raid-hurt`, `pack-enchantments`, `body-armor-wear` +4 | yes | 1132 | L | M |
| `damage <target> <amount> <damageType> at <location>` | `entity-damage`, `shields` | yes | 12472 | L | M |
| `damage <target> <amount> <damageType> by <entity>` | `raid-victory`, `pack-enchantments`, `piglin-drops` +22 | yes | 6678 | L | M |
| `damage <target> <amount> <damageType> by <entity> from <cause>` | `entity-damage` | yes | 6190 | L | M |
| `data get block <target>` | `spawners`, `spawner-rules`, `trial-spawners` +48 | yes | 7696 | L | M |
| `data get block <target> <path>` | `spawner-kinds`, `trial-spawners`, `trial-pair` +35 | yes | 7696 | L | M |
| `data get block <target> <path> <scale>` | `select`, `select-mate` | yes | 7696 | L | M |
| `data get entity <target>` | `hopper-cart-menu`, `end-portal-riders`, `chunk-spawns` +32 | yes | 4030 | L | M |
| `data get entity <target> <path>` | `hopper-cart-menu`, `spawner-gear`, `trial-spawners` +148 | yes | 4030 | L | M |
| `data get entity <target> <path> <scale>` | `select`, `select-mate` | yes | 4030 | L | M |
| `data get storage <target>` | `select`, `select-mate`, `data-compute` | yes | 434 | L | M |
| `data get storage <target> <path>` | `select`, `select-mate` | yes | 434 | L | M |
| `data get storage <target> <path> <scale>` | `select`, `select-mate` | yes | 434 | L | M |
| `data merge block <target> <nbt>` | `lectern-take`, `lectern-clicks`, `lectern-menu` +2 | yes | 7696 | L | M |
| `data merge entity <target> <nbt>` | `raid`, `raid-wave`, `raid-villagers` +19 | yes | 4030 | L | M |
| `data merge storage <target> <nbt>` | `select`, `select-mate` | yes | 434 | L | M |
| `data modify block <target> <targetPath> append compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> append compute block <computePos> integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> append compute default float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> append compute default integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> append compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> append compute entity <computeTarget> integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> append from block <source>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> append from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> append from entity <source>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> append from entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> append from storage <source>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> append from storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> append string block <source>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> append string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> append string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> append string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> append string entity <source>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> append string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> append string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> append string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> append string storage <source>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> append string storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> append string storage <source> <sourcePath> <start>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> append string storage <source> <sourcePath> <start> <end>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> append value <value>` | `world-commands` | yes | 5326 | L | M |
| `data modify block <target> <targetPath> insert <index> compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> insert <index> compute block <computePos> integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> insert <index> compute default float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> insert <index> compute default integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> insert <index> compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> insert <index> compute entity <computeTarget> integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> insert <index> from block <source>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> insert <index> from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> insert <index> from entity <source>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> insert <index> from entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> insert <index> from storage <source>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> insert <index> from storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> insert <index> string block <source>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> insert <index> string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> insert <index> string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> insert <index> string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> insert <index> string entity <source>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> insert <index> string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> insert <index> string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> insert <index> string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> insert <index> string storage <source>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> insert <index> string storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> insert <index> string storage <source> <sourcePath> <start>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> insert <index> string storage <source> <sourcePath> <start> <end>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> insert <index> value <value>` | none | yes | 5326 | L | M |
| `data modify block <target> <targetPath> merge compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> merge compute block <computePos> integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> merge compute default float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> merge compute default integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> merge compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> merge compute entity <computeTarget> integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> merge from block <source>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> merge from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> merge from entity <source>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> merge from entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> merge from storage <source>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> merge from storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> merge string block <source>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> merge string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> merge string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> merge string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> merge string entity <source>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> merge string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> merge string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> merge string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> merge string storage <source>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> merge string storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> merge string storage <source> <sourcePath> <start>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> merge string storage <source> <sourcePath> <start> <end>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> merge value <value>` | none | yes | 5326 | L | M |
| `data modify block <target> <targetPath> prepend compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> prepend compute block <computePos> integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> prepend compute default float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> prepend compute default integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> prepend compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> prepend compute entity <computeTarget> integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> prepend from block <source>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> prepend from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> prepend from entity <source>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> prepend from entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> prepend from storage <source>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> prepend from storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> prepend string block <source>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> prepend string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> prepend string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> prepend string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> prepend string entity <source>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> prepend string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> prepend string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> prepend string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> prepend string storage <source>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> prepend string storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> prepend string storage <source> <sourcePath> <start>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> prepend string storage <source> <sourcePath> <start> <end>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> prepend value <value>` | none | yes | 5326 | L | M |
| `data modify block <target> <targetPath> set compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> set compute block <computePos> integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> set compute default float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> set compute default integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> set compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify block <target> <targetPath> set compute entity <computeTarget> integer <provider>` | none | no | 103 | L | M |
| `data modify block <target> <targetPath> set from block <source>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> set from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> set from entity <source>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> set from entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> set from storage <source>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> set from storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> set string block <source>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> set string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> set string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> set string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify block <target> <targetPath> set string entity <source>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> set string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> set string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> set string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify block <target> <targetPath> set string storage <source>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> set string storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> set string storage <source> <sourcePath> <start>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> set string storage <source> <sourcePath> <start> <end>` | none | yes | 434 | L | M |
| `data modify block <target> <targetPath> set value <value>` | `world-commands` | yes | 5326 | L | M |
| `data modify entity <target> <targetPath> append compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify entity <target> <targetPath> append compute block <computePos> integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> append compute default float <provider>` | none | yes | 557 | L | M |
| `data modify entity <target> <targetPath> append compute default integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> append compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify entity <target> <targetPath> append compute entity <computeTarget> integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> append from block <source>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> append from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> append from entity <source>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> append from entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> append from storage <source>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> append from storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> append string block <source>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> append string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> append string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> append string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> append string entity <source>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> append string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> append string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> append string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> append string storage <source>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> append string storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> append string storage <source> <sourcePath> <start>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> append string storage <source> <sourcePath> <start> <end>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> append value <value>` | `entity-data` | yes | 5326 | L | M |
| `data modify entity <target> <targetPath> insert <index> compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify entity <target> <targetPath> insert <index> compute block <computePos> integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> insert <index> compute default float <provider>` | none | yes | 557 | L | M |
| `data modify entity <target> <targetPath> insert <index> compute default integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> insert <index> compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify entity <target> <targetPath> insert <index> compute entity <computeTarget> integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> insert <index> from block <source>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> insert <index> from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> insert <index> from entity <source>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> insert <index> from entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> insert <index> from storage <source>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> insert <index> from storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> insert <index> string block <source>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> insert <index> string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> insert <index> string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> insert <index> string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> insert <index> string entity <source>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> insert <index> string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> insert <index> string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> insert <index> string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> insert <index> string storage <source>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> insert <index> string storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> insert <index> string storage <source> <sourcePath> <start>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> insert <index> string storage <source> <sourcePath> <start> <end>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> insert <index> value <value>` | none | yes | 5326 | L | M |
| `data modify entity <target> <targetPath> merge compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify entity <target> <targetPath> merge compute block <computePos> integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> merge compute default float <provider>` | none | yes | 557 | L | M |
| `data modify entity <target> <targetPath> merge compute default integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> merge compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify entity <target> <targetPath> merge compute entity <computeTarget> integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> merge from block <source>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> merge from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> merge from entity <source>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> merge from entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> merge from storage <source>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> merge from storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> merge string block <source>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> merge string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> merge string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> merge string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> merge string entity <source>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> merge string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> merge string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> merge string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> merge string storage <source>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> merge string storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> merge string storage <source> <sourcePath> <start>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> merge string storage <source> <sourcePath> <start> <end>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> merge value <value>` | none | yes | 5326 | L | M |
| `data modify entity <target> <targetPath> prepend compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify entity <target> <targetPath> prepend compute block <computePos> integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> prepend compute default float <provider>` | none | yes | 557 | L | M |
| `data modify entity <target> <targetPath> prepend compute default integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> prepend compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify entity <target> <targetPath> prepend compute entity <computeTarget> integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> prepend from block <source>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> prepend from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> prepend from entity <source>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> prepend from entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> prepend from storage <source>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> prepend from storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> prepend string block <source>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> prepend string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> prepend string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> prepend string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> prepend string entity <source>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> prepend string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> prepend string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> prepend string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> prepend string storage <source>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> prepend string storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> prepend string storage <source> <sourcePath> <start>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> prepend string storage <source> <sourcePath> <start> <end>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> prepend value <value>` | none | yes | 5326 | L | M |
| `data modify entity <target> <targetPath> set compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify entity <target> <targetPath> set compute block <computePos> integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> set compute default float <provider>` | `data-compute` | yes | 557 | L | M |
| `data modify entity <target> <targetPath> set compute default integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> set compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify entity <target> <targetPath> set compute entity <computeTarget> integer <provider>` | none | no | 103 | L | M |
| `data modify entity <target> <targetPath> set from block <source>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> set from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> set from entity <source>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> set from entity <source> <sourcePath>` | `glide-boost`, `end-pearl`, `world-commands` | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> set from storage <source>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> set from storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> set string block <source>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> set string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> set string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> set string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify entity <target> <targetPath> set string entity <source>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> set string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> set string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> set string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify entity <target> <targetPath> set string storage <source>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> set string storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> set string storage <source> <sourcePath> <start>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> set string storage <source> <sourcePath> <start> <end>` | none | yes | 434 | L | M |
| `data modify entity <target> <targetPath> set value <value>` | `entity-data` | yes | 5326 | L | M |
| `data modify storage <target> <targetPath> append compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify storage <target> <targetPath> append compute block <computePos> integer <provider>` | none | no | 103 | L | M |
| `data modify storage <target> <targetPath> append compute default float <provider>` | none | yes | 557 | L | M |
| `data modify storage <target> <targetPath> append compute default integer <provider>` | `data-compute` | no | 103 | L | M |
| `data modify storage <target> <targetPath> append compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify storage <target> <targetPath> append compute entity <computeTarget> integer <provider>` | none | no | 103 | L | M |
| `data modify storage <target> <targetPath> append from block <source>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> append from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> append from entity <source>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> append from entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> append from storage <source>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> append from storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> append string block <source>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> append string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> append string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> append string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> append string entity <source>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> append string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> append string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> append string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> append string storage <source>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> append string storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> append string storage <source> <sourcePath> <start>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> append string storage <source> <sourcePath> <start> <end>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> append value <value>` | `select`, `select-mate` | yes | 5326 | L | M |
| `data modify storage <target> <targetPath> insert <index> compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify storage <target> <targetPath> insert <index> compute block <computePos> integer <provider>` | none | no | 103 | L | M |
| `data modify storage <target> <targetPath> insert <index> compute default float <provider>` | none | yes | 557 | L | M |
| `data modify storage <target> <targetPath> insert <index> compute default integer <provider>` | `data-compute` | no | 103 | L | M |
| `data modify storage <target> <targetPath> insert <index> compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify storage <target> <targetPath> insert <index> compute entity <computeTarget> integer <provider>` | none | no | 103 | L | M |
| `data modify storage <target> <targetPath> insert <index> from block <source>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> insert <index> from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> insert <index> from entity <source>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> insert <index> from entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> insert <index> from storage <source>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> insert <index> from storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> insert <index> string block <source>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> insert <index> string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> insert <index> string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> insert <index> string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> insert <index> string entity <source>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> insert <index> string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> insert <index> string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> insert <index> string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> insert <index> string storage <source>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> insert <index> string storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> insert <index> string storage <source> <sourcePath> <start>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> insert <index> string storage <source> <sourcePath> <start> <end>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> insert <index> value <value>` | `select`, `select-mate` | yes | 5326 | L | M |
| `data modify storage <target> <targetPath> merge compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify storage <target> <targetPath> merge compute block <computePos> integer <provider>` | none | no | 103 | L | M |
| `data modify storage <target> <targetPath> merge compute default float <provider>` | none | yes | 557 | L | M |
| `data modify storage <target> <targetPath> merge compute default integer <provider>` | `data-compute` | no | 103 | L | M |
| `data modify storage <target> <targetPath> merge compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify storage <target> <targetPath> merge compute entity <computeTarget> integer <provider>` | none | no | 103 | L | M |
| `data modify storage <target> <targetPath> merge from block <source>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> merge from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> merge from entity <source>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> merge from entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> merge from storage <source>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> merge from storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> merge string block <source>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> merge string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> merge string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> merge string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> merge string entity <source>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> merge string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> merge string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> merge string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> merge string storage <source>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> merge string storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> merge string storage <source> <sourcePath> <start>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> merge string storage <source> <sourcePath> <start> <end>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> merge value <value>` | `select`, `select-mate` | yes | 5326 | L | M |
| `data modify storage <target> <targetPath> prepend compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify storage <target> <targetPath> prepend compute block <computePos> integer <provider>` | none | no | 103 | L | M |
| `data modify storage <target> <targetPath> prepend compute default float <provider>` | none | yes | 557 | L | M |
| `data modify storage <target> <targetPath> prepend compute default integer <provider>` | none | no | 103 | L | M |
| `data modify storage <target> <targetPath> prepend compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify storage <target> <targetPath> prepend compute entity <computeTarget> integer <provider>` | none | no | 103 | L | M |
| `data modify storage <target> <targetPath> prepend from block <source>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> prepend from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> prepend from entity <source>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> prepend from entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> prepend from storage <source>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> prepend from storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> prepend string block <source>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> prepend string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> prepend string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> prepend string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> prepend string entity <source>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> prepend string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> prepend string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> prepend string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> prepend string storage <source>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> prepend string storage <source> <sourcePath>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> prepend string storage <source> <sourcePath> <start>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> prepend string storage <source> <sourcePath> <start> <end>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> prepend value <value>` | `select`, `select-mate` | yes | 5326 | L | M |
| `data modify storage <target> <targetPath> set compute block <computePos> float <provider>` | none | yes | 557 | L | M |
| `data modify storage <target> <targetPath> set compute block <computePos> integer <provider>` | `data-compute` | no | 103 | L | M |
| `data modify storage <target> <targetPath> set compute default float <provider>` | `data-compute` | yes | 557 | L | M |
| `data modify storage <target> <targetPath> set compute default integer <provider>` | `data-compute` | no | 103 | L | M |
| `data modify storage <target> <targetPath> set compute entity <computeTarget> float <provider>` | none | yes | 557 | L | M |
| `data modify storage <target> <targetPath> set compute entity <computeTarget> integer <provider>` | `data-compute` | no | 103 | L | M |
| `data modify storage <target> <targetPath> set from block <source>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> set from block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> set from entity <source>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> set from entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> set from storage <source>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> set from storage <source> <sourcePath>` | `select`, `select-mate` | yes | 434 | L | M |
| `data modify storage <target> <targetPath> set string block <source>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> set string block <source> <sourcePath>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> set string block <source> <sourcePath> <start>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> set string block <source> <sourcePath> <start> <end>` | none | yes | 7696 | L | M |
| `data modify storage <target> <targetPath> set string entity <source>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> set string entity <source> <sourcePath>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> set string entity <source> <sourcePath> <start>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> set string entity <source> <sourcePath> <start> <end>` | none | yes | 4030 | L | M |
| `data modify storage <target> <targetPath> set string storage <source>` | none | yes | 434 | L | M |
| `data modify storage <target> <targetPath> set string storage <source> <sourcePath>` | `select`, `select-mate` | yes | 434 | L | M |
| `data modify storage <target> <targetPath> set string storage <source> <sourcePath> <start>` | `select`, `select-mate` | yes | 434 | L | M |
| `data modify storage <target> <targetPath> set string storage <source> <sourcePath> <start> <end>` | `select`, `select-mate` | yes | 434 | L | M |
| `data modify storage <target> <targetPath> set value <value>` | `select`, `select-mate`, `block-items` +2 | yes | 5326 | L | M |
| `data remove block <target> <path>` | `world-commands` | yes | 7696 | L | M |
| `data remove entity <target> <path>` | `entity-data` | yes | 4030 | L | M |
| `data remove storage <target> <path>` | `select`, `select-mate` | yes | 434 | L | M |
| `datapack create <id> <description>` | `select`, `select-mate` | yes | 220 | L | M |
| `datapack disable <name>` | `select`, `select-mate` | yes | 24 | L | M |
| `datapack enable <name>` | `select`, `select-mate` | yes | 54 | L | M |
| `datapack enable <name> after <existing>` | `select`, `select-mate` | yes | 1895 | L | M |
| `datapack enable <name> before <existing>` | `select`, `select-mate` | yes | 1534 | L | M |
| `datapack enable <name> first` | `select`, `select-mate` | yes | 2942 | L | M |
| `datapack enable <name> last` | none | yes | 1957 | L | M |
| `datapack list` | `select`, `select-mate` | yes | 3738 | L | M |
| `datapack list available` | `select`, `select-mate` | no | 30 | L | M |
| `datapack list enabled` | `select`, `select-mate` | yes | 115 | L | M |
| `debug function <name>` | `select`, `select-mate`, `world-commands` | yes | 253 | L | M |
| `debug start` | `world-commands` | yes | 1690 | L | M |
| `debug stop` | `world-commands` | yes | 333 | L | M |
| `defaultgamemode <gamemode>` | `world-commands` | yes | 5 | L | M |
| `deop <targets>` | `world-commands` | yes | 15 | L | M |
| `dialog clear <targets>` | `world-commands` | yes | 522 | L | M |
| `dialog show <targets> <dialog>` | `world-commands` | yes | 489 | L | M |
| `difficulty` | `preset-debug`, `picks`, `world-commands` | yes | 392 | L | M |
| `difficulty easy` | `world-commands` | yes | 20 | L | M |
| `difficulty hard` | `zombie-doors`, `zombie-reinforce`, `brute-kill` +3 | yes | 127 | L | M |
| `difficulty normal` | `spawner-kinds`, `spawner-guardians`, `omen-convert` +24 | yes | 145 | L | M |
| `difficulty peaceful` | `world-commands` | yes | 120 | L | M |
| `effect clear` | none | yes | 522 | L | M |
| `effect clear <targets>` | `shulker-split`, `boat-dry-player`, `tick-order` +41 | yes | 522 | L | M |
| `effect clear <targets> <effect>` | `entity-commands`, `villager-hero` | yes | 522 | L | M |
| `effect give <targets> <effect>` | none | yes | 201 | L | M |
| `effect give <targets> <effect> infinite` | none | yes | 136 | L | M |
| `effect give <targets> <effect> infinite <amplifier>` | none | yes | 136 | L | M |
| `effect give <targets> <effect> infinite <amplifier> <hideParticles>` | `trial-spawners`, `trial-pair`, `odd-spawns` +1 | yes | 136 | L | M |
| `effect give <targets> <effect> <seconds>` | `entity-commands` | yes | 201 | L | M |
| `effect give <targets> <effect> <seconds> <amplifier>` | `raid`, `raid-wave`, `raid-villagers` +19 | yes | 201 | L | M |
| `effect give <targets> <effect> <seconds> <amplifier> <hideParticles>` | `fortune`, `creeper-heads`, `pack-enchantments` +77 | yes | 201 | L | M |
| `enchant <targets> <enchantment>` | `world-commands` | yes | 30 | L | M |
| `enchant <targets> <enchantment> <level>` | `world-commands` | yes | 30 | L | M |
| `execute align <axes> → execute` | `select`, `select-mate` | yes | 5 | L | M |
| `execute anchored <anchor> → execute` | `shulker-scale`, `select`, `select-mate` | yes | 7 | L | M |
| `execute as <targets> → execute` | `raid-victory`, `fox-food`, `freeze-damage` +31 | yes | 15279 | L | M |
| `execute at <targets> → execute` | `markers`, `select`, `select-mate` +4 | yes | 12472 | L | M |
| `execute facing entity <targets> <anchor> → execute` | `select`, `select-mate` | yes | 4030 | L | M |
| `execute facing <pos> → execute` | `select`, `select-mate` | yes | 812 | L | M |
| `execute if biome <pos> <biome> → execute` | `preset-single-biome`, `pack-dimension`, `pack-preset` +1 | yes | 896 | L | M |
| `execute if block <pos> <block> → execute` | `wither-roses`, `pillar-axis`, `mushroom-blocks` +25 | yes | 7696 | L | M |
| `execute if blocks <start> <end> <destination> all → execute` | `select`, `select-mate` | yes | 4052 | L | M |
| `execute if blocks <start> <end> <destination> masked → execute` | `select`, `select-mate` | yes | 28 | L | M |
| `execute if data block <source> <path> → execute` | none | yes | 7696 | L | M |
| `execute if data entity <source> <path> → execute` | none | yes | 4030 | L | M |
| `execute if data storage <source> <path> → execute` | `select`, `select-mate` | yes | 434 | L | M |
| `execute if dimension <dimension> → execute` | `select`, `select-mate` | yes | 819 | L | M |
| `execute if entity <entities> → execute` | `pack-enchantments`, `sweep-pets`, `shulker-split` +21 | yes | 4030 | L | M |
| `execute if function <name> → execute` | `select`, `select-mate` | yes | 253 | L | M |
| `execute if items block <source> <slots> <item_predicate> → execute` | `block-items`, `world-commands` | yes | 7696 | L | M |
| `execute if items entity <source> <slots> <item_predicate> → execute` | `item-functions`, `display-slots`, `mob-slots` +4 | yes | 4030 | L | M |
| `execute if loaded <pos> → execute` | `select`, `select-mate` | yes | 616 | L | M |
| `execute if predicate <predicate> → execute` | `item-functions`, `egg-variants`, `select` +6 | yes | 250 | L | M |
| `execute if score <target> <targetObjective> < <source> <sourceObjective> → execute` | `score-compare`, `select`, `select-mate` | yes | 171 | L | M |
| `execute if score <target> <targetObjective> <= <source> <sourceObjective> → execute` | `score-compare` | yes | 171 | L | M |
| `execute if score <target> <targetObjective> = <source> <sourceObjective> → execute` | `score-compare`, `select`, `select-mate` | yes | 171 | L | M |
| `execute if score <target> <targetObjective> > <source> <sourceObjective> → execute` | `score-compare` | yes | 171 | L | M |
| `execute if score <target> <targetObjective> >= <source> <sourceObjective> → execute` | `score-compare` | yes | 171 | L | M |
| `execute if score <target> <targetObjective> matches <range> → execute` | `select`, `select-mate` | yes | 153 | L | M |
| `execute if slots block <source> <slots> → execute` | `block-items` | yes | 7696 | L | M |
| `execute if slots entity <source> <slots> → execute` | `clear` | yes | 4030 | L | M |
| `execute if stopwatch <id> <range> → execute` | `world-commands` | yes | 29 | L | M |
| `execute in <dimension> → execute` | `nether-water`, `pack-dimension`, `dragon-command-kill` +16 | yes | 18712 | L | M |
| `execute on attacker → execute` | `interactions`, `hurt-save`, `world-commands` | yes | 327 | L | M |
| `execute on controller → execute` | `world-commands` | yes | 3 | L | M |
| `execute on leasher → execute` | none | yes | 3 | L | M |
| `execute on origin → execute` | `world-commands` | yes | 319 | L | M |
| `execute on owner → execute` | `world-commands` | yes | 1317 | L | M |
| `execute on passengers → execute` | `markers`, `interactions`, `mannequin-riders` +1 | yes | 222 | L | M |
| `execute on target → execute` | `interactions`, `world-commands` | yes | 2660 | L | M |
| `execute on vehicle → execute` | `displays`, `mannequin-riders`, `mannequin-back` +1 | yes | 535 | L | M |
| `execute positioned as <targets> → execute` | `select`, `select-mate`, `selectors` | yes | 15279 | L | M |
| `execute positioned over <heightmap> → execute` | `select`, `select-mate`, `structure-piece` | yes | 712 | L | M |
| `execute positioned <pos> → execute` | `bastion-placed`, `trial-placed`, `chunk-spawns` +9 | yes | 9 | L | M |
| `execute rotated as <targets> → execute` | `select`, `select-mate` | yes | 15279 | L | M |
| `execute rotated <rot> → execute` | `select`, `select-mate` | yes | 18 | L | M |
| `execute run → a command` | `raid-victory`, `bastion-placed`, `trial-placed` +57 | yes | 915 | L | M |
| `execute store result block <target> <path> byte <scale> → execute` | `store-block` | yes | 295 | L | M |
| `execute store result block <target> <path> double <scale> → execute` | none | yes | 172 | L | M |
| `execute store result block <target> <path> float <scale> → execute` | none | yes | 557 | L | M |
| `execute store result block <target> <path> int <scale> → execute` | `store-block` | yes | 326 | L | M |
| `execute store result block <target> <path> long <scale> → execute` | none | yes | 397 | L | M |
| `execute store result block <target> <path> short <scale> → execute` | `store-block` | yes | 168 | L | M |
| `execute store result bossbar <id> max → execute` | none | yes | 1815 | L | M |
| `execute store result bossbar <id> value → execute` | `select`, `select-mate`, `bossbars` +1 | yes | 5326 | L | M |
| `execute store result entity <target> <path> byte <scale> → execute` | none | yes | 295 | L | M |
| `execute store result entity <target> <path> double <scale> → execute` | none | yes | 172 | L | M |
| `execute store result entity <target> <path> float <scale> → execute` | `select`, `select-mate` | yes | 557 | L | M |
| `execute store result entity <target> <path> int <scale> → execute` | none | yes | 326 | L | M |
| `execute store result entity <target> <path> long <scale> → execute` | none | yes | 397 | L | M |
| `execute store result entity <target> <path> short <scale> → execute` | none | yes | 168 | L | M |
| `execute store result score <targets> <objective> → execute` | `select`, `select-mate` | yes | 171 | L | M |
| `execute store result storage <target> <path> byte <scale> → execute` | `select`, `select-mate` | yes | 295 | L | M |
| `execute store result storage <target> <path> double <scale> → execute` | `select`, `select-mate` | yes | 172 | L | M |
| `execute store result storage <target> <path> float <scale> → execute` | `select`, `select-mate` | yes | 557 | L | M |
| `execute store result storage <target> <path> int <scale> → execute` | `select`, `select-mate` | yes | 326 | L | M |
| `execute store result storage <target> <path> long <scale> → execute` | `select`, `select-mate` | yes | 397 | L | M |
| `execute store result storage <target> <path> short <scale> → execute` | `select`, `select-mate` | yes | 168 | L | M |
| `execute store success block <target> <path> byte <scale> → execute` | `store-block` | yes | 295 | L | M |
| `execute store success block <target> <path> double <scale> → execute` | none | yes | 172 | L | M |
| `execute store success block <target> <path> float <scale> → execute` | none | yes | 557 | L | M |
| `execute store success block <target> <path> int <scale> → execute` | none | yes | 326 | L | M |
| `execute store success block <target> <path> long <scale> → execute` | none | yes | 397 | L | M |
| `execute store success block <target> <path> short <scale> → execute` | none | yes | 168 | L | M |
| `execute store success bossbar <id> max → execute` | `bossbars`, `bossbars-mate` | yes | 1815 | L | M |
| `execute store success bossbar <id> value → execute` | none | yes | 5326 | L | M |
| `execute store success entity <target> <path> byte <scale> → execute` | none | yes | 295 | L | M |
| `execute store success entity <target> <path> double <scale> → execute` | none | yes | 172 | L | M |
| `execute store success entity <target> <path> float <scale> → execute` | none | yes | 557 | L | M |
| `execute store success entity <target> <path> int <scale> → execute` | none | yes | 326 | L | M |
| `execute store success entity <target> <path> long <scale> → execute` | none | yes | 397 | L | M |
| `execute store success entity <target> <path> short <scale> → execute` | none | yes | 168 | L | M |
| `execute store success score <targets> <objective> → execute` | `score-compare`, `select`, `select-mate` | yes | 171 | L | M |
| `execute store success storage <target> <path> byte <scale> → execute` | none | yes | 295 | L | M |
| `execute store success storage <target> <path> double <scale> → execute` | none | yes | 172 | L | M |
| `execute store success storage <target> <path> float <scale> → execute` | none | yes | 557 | L | M |
| `execute store success storage <target> <path> int <scale> → execute` | `select`, `select-mate` | yes | 326 | L | M |
| `execute store success storage <target> <path> long <scale> → execute` | none | yes | 397 | L | M |
| `execute store success storage <target> <path> short <scale> → execute` | none | yes | 168 | L | M |
| `execute summon <entity> → execute` | `world-commands` | yes | 46 | L | M |
| `execute unless biome <pos> <biome> → execute` | `block-items` | yes | 896 | L | M |
| `execute unless block <pos> <block> → execute` | none | yes | 7696 | L | M |
| `execute unless blocks <start> <end> <destination> all → execute` | none | yes | 4052 | L | M |
| `execute unless blocks <start> <end> <destination> masked → execute` | none | yes | 28 | L | M |
| `execute unless data block <source> <path> → execute` | none | yes | 7696 | L | M |
| `execute unless data entity <source> <path> → execute` | none | yes | 4030 | L | M |
| `execute unless data storage <source> <path> → execute` | `select`, `select-mate` | yes | 434 | L | M |
| `execute unless dimension <dimension> → execute` | none | yes | 819 | L | M |
| `execute unless entity <entities> → execute` | `select`, `select-mate` | yes | 4030 | L | M |
| `execute unless function <name> → execute` | `select`, `select-mate` | yes | 253 | L | M |
| `execute unless items block <source> <slots> <item_predicate> → execute` | `block-items` | yes | 7696 | L | M |
| `execute unless items entity <source> <slots> <item_predicate> → execute` | `clear` | yes | 4030 | L | M |
| `execute unless loaded <pos> → execute` | none | yes | 616 | L | M |
| `execute unless predicate <predicate> → execute` | `select`, `select-mate` | yes | 250 | L | M |
| `execute unless score <target> <targetObjective> < <source> <sourceObjective> → execute` | `score-compare` | yes | 171 | L | M |
| `execute unless score <target> <targetObjective> <= <source> <sourceObjective> → execute` | `score-compare` | yes | 171 | L | M |
| `execute unless score <target> <targetObjective> = <source> <sourceObjective> → execute` | `score-compare` | yes | 171 | L | M |
| `execute unless score <target> <targetObjective> > <source> <sourceObjective> → execute` | `score-compare` | yes | 171 | L | M |
| `execute unless score <target> <targetObjective> >= <source> <sourceObjective> → execute` | `score-compare` | yes | 171 | L | M |
| `execute unless score <target> <targetObjective> matches <range> → execute` | `score-compare` | yes | 153 | L | M |
| `execute unless slots block <source> <slots> → execute` | none | yes | 7696 | L | M |
| `execute unless slots entity <source> <slots> → execute` | none | yes | 4030 | L | M |
| `execute unless stopwatch <id> <range> → execute` | none | yes | 29 | L | M |
| `experience add <target> <amount>` | none | yes | 1932 | L | M |
| `experience add <target> <amount> levels` | none | yes | 3043 | L | M |
| `experience add <target> <amount> points` | none | yes | 256 | L | M |
| `experience query <target> levels` | none | yes | 3043 | L | M |
| `experience query <target> points` | none | yes | 256 | L | M |
| `experience set <target> <amount>` | none | yes | 2694 | L | M |
| `experience set <target> <amount> levels` | `enchanting`, `anvil`, `loot-predicates` | yes | 3043 | L | M |
| `experience set <target> <amount> points` | none | yes | 256 | L | M |
| `fetchprofile entity <entity>` | `mannequins`, `world-commands` | yes | 4030 | L | M |
| `fetchprofile id <id>` | none | yes | 12556 | L | M |
| `fetchprofile name <name>` | `world-commands` | yes | 7925 | L | M |
| `fill <from> <to> <block>` | `cure`, `hopper-cart-menu`, `spawner-guardians` +149 | yes | 239 | L | M |
| `fill <from> <to> <block> destroy` | `select`, `select-mate` | yes | 39 | L | M |
| `fill <from> <to> <block> hollow` | `cure`, `spawners`, `spawner-kinds` +16 | yes | 5 | L | M |
| `fill <from> <to> <block> keep` | `select`, `select-mate` | yes | 656 | L | M |
| `fill <from> <to> <block> outline` | `select`, `select-mate` | yes | 29 | L | M |
| `fill <from> <to> <block> replace` | none | yes | 115 | L | M |
| `fill <from> <to> <block> replace <filter>` | `leaves-decay`, `stem-fruit`, `conduit` +69 | yes | 115 | L | M |
| `fill <from> <to> <block> replace <filter> destroy` | none | yes | 39 | L | M |
| `fill <from> <to> <block> replace <filter> hollow` | none | yes | 5 | L | M |
| `fill <from> <to> <block> replace <filter> outline` | none | yes | 29 | L | M |
| `fill <from> <to> <block> replace <filter> strict` | none | yes | 92 | L | M |
| `fill <from> <to> <block> strict` | none | yes | 92 | L | M |
| `fillbiome <from> <to> <biome>` | `snow-ice`, `world-commands` | yes | 13 | L | M |
| `fillbiome <from> <to> <biome> replace <filter>` | `world-commands` | yes | 115 | L | M |
| `forceload add <from>` | `kill-blows`, `nether-water`, `tp-dimension-hanging` +4 | yes | 1932 | L | M |
| `forceload add <from> <to>` | `bastion-placed`, `trial-placed`, `thunder` +10 | yes | 1932 | L | M |
| `forceload query` | `forceload` | yes | 106 | L | M |
| `forceload query <pos>` | `forceload` | yes | 106 | L | M |
| `forceload remove all` | `bastion-placed`, `trial-placed`, `thunder` +2 | yes | 4052 | L | M |
| `forceload remove <from>` | `structure-piece`, `forceload` | yes | 1400 | L | M |
| `forceload remove <from> <to>` | none | yes | 1400 | L | M |
| `function <name>` | `select`, `select-mate`, `command-limits` +1 | yes | 253 | L | M |
| `function <name> <arguments>` | `select`, `select-mate`, `function-permission` | yes | 253 | L | M |
| `function <name> with block <source>` | none | yes | 7696 | L | M |
| `function <name> with block <source> <path>` | none | yes | 7696 | L | M |
| `function <name> with entity <source>` | none | yes | 4030 | L | M |
| `function <name> with entity <source> <path>` | none | yes | 4030 | L | M |
| `function <name> with storage <source>` | `select`, `select-mate` | yes | 434 | L | M |
| `function <name> with storage <source> <path>` | `select`, `select-mate` | yes | 434 | L | M |
| `gamemode <gamemode>` | `fox-eat`, `fox-kit`, `hopper-cart-menu` +492 | yes | 50 | L | M |
| `gamemode <gamemode> <target>` | `trial-pair`, `trial-pair-mate`, `select` +2 | yes | 50 | L | M |
| `gamerule advance_time` | none | yes | 35 | L | M |
| `gamerule advance_time <value>` | `gamerules` | yes | 35 | L | M |
| `gamerule advance_weather` | `preset-debug` | yes | 28 | L | M |
| `gamerule advance_weather <value>` | `weather-cycle` | yes | 28 | L | M |
| `gamerule allow_entering_nether_using_portals` | none | yes | 14 | L | M |
| `gamerule allow_entering_nether_using_portals <value>` | none | yes | 14 | L | M |
| `gamerule block_drops` | none | yes | 34 | L | M |
| `gamerule block_drops <value>` | none | yes | 34 | L | M |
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
| `gamerule entity_drops` | none | yes | 57 | L | M |
| `gamerule entity_drops <value>` | none | yes | 57 | L | M |
| `gamerule fall_damage` | `picks` | yes | 15 | L | M |
| `gamerule fall_damage <value>` | none | yes | 15 | L | M |
| `gamerule fire_damage` | none | yes | 9 | L | M |
| `gamerule fire_damage <value>` | none | yes | 9 | L | M |
| `gamerule fire_spread_radius_around_player` | none | yes | 15 | L | M |
| `gamerule fire_spread_radius_around_player <value>` | none | yes | 15 | L | M |
| `gamerule forgive_dead_players` | none | yes | 47 | L | M |
| `gamerule forgive_dead_players <value>` | none | yes | 47 | L | M |
| `gamerule freeze_damage` | none | yes | 9 | L | M |
| `gamerule freeze_damage <value>` | none | yes | 9 | L | M |
| `gamerule global_sound_events` | none | yes | 12 | L | M |
| `gamerule global_sound_events <value>` | none | yes | 12 | L | M |
| `gamerule immediate_respawn` | none | yes | 10 | L | M |
| `gamerule immediate_respawn <value>` | `gamerules` | yes | 10 | L | M |
| `gamerule keep_inventory` | `gamerules` | yes | 29 | L | M |
| `gamerule keep_inventory <value>` | `rule-screen`, `gamerules` | yes | 29 | L | M |
| `gamerule lava_source_conversion` | none | yes | 22 | L | M |
| `gamerule lava_source_conversion <value>` | none | yes | 22 | L | M |
| `gamerule limited_crafting` | none | yes | 16 | L | M |
| `gamerule limited_crafting <value>` | `limited-crafting`, `gamerules` | yes | 16 | L | M |
| `gamerule locator_bar` | none | yes | 35 | L | M |
| `gamerule locator_bar <value>` | `gamerules` | yes | 35 | L | M |
| `gamerule log_admin_commands` | none | yes | 7 | L | M |
| `gamerule log_admin_commands <value>` | none | yes | 7 | L | M |
| `gamerule max_block_modifications` | none | yes | 28 | L | M |
| `gamerule max_block_modifications <value>` | none | yes | 28 | L | M |
| `gamerule max_command_forks` | none | yes | 9 | L | M |
| `gamerule max_command_forks <value>` | `command-limits` | yes | 9 | L | M |
| `gamerule max_command_sequence_length` | none | yes | 10 | L | M |
| `gamerule max_command_sequence_length <value>` | `command-limits` | yes | 10 | L | M |
| `gamerule max_entity_cramming` | `picks` | yes | 16 | L | M |
| `gamerule max_entity_cramming <value>` | none | yes | 16 | L | M |
| `gamerule max_minecart_speed` | none | yes | 16 | L | M |
| `gamerule max_minecart_speed <value>` | `new-minecarts` | yes | 16 | L | M |
| `gamerule max_snow_accumulation_height` | none | yes | 16 | L | M |
| `gamerule max_snow_accumulation_height <value>` | `snow-ice` | yes | 16 | L | M |
| `gamerule mob_drops` | none | yes | 43 | L | M |
| `gamerule mob_drops <value>` | none | yes | 43 | L | M |
| `gamerule mob_explosion_drop_decay` | none | no | 9 | L | M |
| `gamerule mob_explosion_drop_decay <value>` | none | no | 9 | L | M |
| `gamerule mob_griefing` | none | yes | 134 | L | M |
| `gamerule mob_griefing <value>` | `creeper-heads`, `wither`, `wither-death` +1 | yes | 134 | L | M |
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
| `gamerule projectiles_can_break_blocks` | none | yes | 23 | L | M |
| `gamerule projectiles_can_break_blocks <value>` | none | yes | 23 | L | M |
| `gamerule pvp` | none | yes | 39 | L | M |
| `gamerule pvp <value>` | none | yes | 39 | L | M |
| `gamerule raids` | none | yes | 184 | L | M |
| `gamerule raids <value>` | none | yes | 184 | L | M |
| `gamerule random_tick_speed` | none | yes | 33 | L | M |
| `gamerule random_tick_speed <value>` | `farmland-dry`, `leaves-decay`, `snow-ice` +8 | yes | 33 | L | M |
| `gamerule reduced_debug_info` | none | yes | 12 | L | M |
| `gamerule reduced_debug_info <value>` | `gamerules` | yes | 12 | L | M |
| `gamerule respawn_radius` | none | yes | 31 | L | M |
| `gamerule respawn_radius <value>` | none | yes | 31 | L | M |
| `gamerule send_command_feedback` | none | yes | 13 | L | M |
| `gamerule send_command_feedback <value>` | `rule-screen` | yes | 13 | L | M |
| `gamerule show_advancement_messages` | none | yes | 23 | L | M |
| `gamerule show_advancement_messages <value>` | none | yes | 23 | L | M |
| `gamerule show_death_messages` | none | yes | 24 | L | M |
| `gamerule show_death_messages <value>` | none | yes | 24 | L | M |
| `gamerule spawn_mobs` | none | yes | 19 | L | M |
| `gamerule spawn_mobs <value>` | `trial-spawners`, `trial-pair`, `odd-spawns` +8 | yes | 19 | L | M |
| `gamerule spawn_monsters` | none | yes | 14 | L | M |
| `gamerule spawn_monsters <value>` | `fortress-spawns`, `nightmares`, `village-cats` +1 | yes | 14 | L | M |
| `gamerule spawn_patrols` | none | yes | 9 | L | M |
| `gamerule spawn_patrols <value>` | `trial-spawners`, `trial-pair`, `odd-spawns` +6 | yes | 9 | L | M |
| `gamerule spawn_phantoms` | none | yes | 16 | L | M |
| `gamerule spawn_phantoms <value>` | `trial-spawners`, `trial-pair`, `odd-spawns` +6 | yes | 16 | L | M |
| `gamerule spawn_wandering_traders` | none | yes | 9 | L | M |
| `gamerule spawn_wandering_traders <value>` | `trial-spawners`, `trial-pair`, `odd-spawns` +6 | yes | 9 | L | M |
| `gamerule spawn_wardens` | none | yes | 13 | L | M |
| `gamerule spawn_wardens <value>` | none | yes | 13 | L | M |
| `gamerule spawner_blocks_work` | none | yes | 11 | L | M |
| `gamerule spawner_blocks_work <value>` | none | yes | 11 | L | M |
| `gamerule spectators_generate_chunks` | none | yes | 11 | L | M |
| `gamerule spectators_generate_chunks <value>` | `spectator-chunks` | yes | 11 | L | M |
| `gamerule spread_vines` | none | yes | 14 | L | M |
| `gamerule spread_vines <value>` | none | yes | 14 | L | M |
| `gamerule tnt_explodes` | none | yes | 53 | L | M |
| `gamerule tnt_explodes <value>` | none | yes | 53 | L | M |
| `gamerule tnt_explosion_drop_decay` | none | no | 10 | L | M |
| `gamerule tnt_explosion_drop_decay <value>` | none | no | 10 | L | M |
| `gamerule universal_anger` | none | yes | 43 | L | M |
| `gamerule universal_anger <value>` | none | yes | 43 | L | M |
| `gamerule water_source_conversion` | none | yes | 21 | L | M |
| `gamerule water_source_conversion <value>` | none | yes | 21 | L | M |
| `give <targets> <item>` | `select`, `select-mate` | yes | 201 | L | M |
| `give <targets> <item> <count>` | `arrow-thorns`, `limited-crafting`, `select` +10 | yes | 201 | L | M |
| `help` | `talk`, `talk-mate` | yes | 17 | L | M |
| `help <command>` | `talk`, `talk-mate` | yes | 17 | L | M |
| `item fill block <target> <slots> from block <source> <sourceSlots>` | none | yes | 7696 | L | M |
| `item fill block <target> <slots> from block <source> <sourceSlots> <modifier>` | none | yes | 7696 | L | M |
| `item fill block <target> <slots> from entity <source> <sourceSlots>` | none | yes | 4030 | L | M |
| `item fill block <target> <slots> from entity <source> <sourceSlots> <modifier>` | none | yes | 4030 | L | M |
| `item fill block <target> <slots> with <item>` | none | yes | 6434 | L | M |
| `item fill block <target> <slots> with <item> <count>` | none | yes | 6434 | L | M |
| `item fill entity <target> <slots> from block <source> <sourceSlots>` | none | yes | 7696 | L | M |
| `item fill entity <target> <slots> from block <source> <sourceSlots> <modifier>` | none | yes | 7696 | L | M |
| `item fill entity <target> <slots> from entity <source> <sourceSlots>` | none | yes | 4030 | L | M |
| `item fill entity <target> <slots> from entity <source> <sourceSlots> <modifier>` | none | yes | 4030 | L | M |
| `item fill entity <target> <slots> with <item>` | `select`, `select-mate` | yes | 6434 | L | M |
| `item fill entity <target> <slots> with <item> <count>` | none | yes | 6434 | L | M |
| `item modify block <target> <slots> <modifier>` | `block-items` | yes | 7696 | L | M |
| `item modify entity <target> <slots> <modifier>` | `item-functions`, `display-slots`, `mob-slots` +7 | yes | 4030 | L | M |
| `item override block <target> <slots> from block <source> <sourceSlots>` | none | yes | 7696 | L | M |
| `item override block <target> <slots> from block <source> <sourceSlots> <modifier>` | none | yes | 7696 | L | M |
| `item override block <target> <slots> from entity <source> <sourceSlots>` | none | yes | 4030 | L | M |
| `item override block <target> <slots> from entity <source> <sourceSlots> <modifier>` | none | yes | 4030 | L | M |
| `item override block <target> <slots> with <item>` | none | yes | 6434 | L | M |
| `item override block <target> <slots> with <item> <count>` | none | yes | 6434 | L | M |
| `item override entity <target> <slots> from block <source> <sourceSlots>` | none | yes | 7696 | L | M |
| `item override entity <target> <slots> from block <source> <sourceSlots> <modifier>` | none | yes | 7696 | L | M |
| `item override entity <target> <slots> from entity <source> <sourceSlots>` | none | yes | 4030 | L | M |
| `item override entity <target> <slots> from entity <source> <sourceSlots> <modifier>` | `select`, `select-mate` | yes | 4030 | L | M |
| `item override entity <target> <slots> with <item>` | none | yes | 6434 | L | M |
| `item override entity <target> <slots> with <item> <count>` | none | yes | 6434 | L | M |
| `item replace block <target> <slots> from block <source> <sourceSlots>` | none | yes | 7696 | L | M |
| `item replace block <target> <slots> from block <source> <sourceSlots> <modifier>` | none | yes | 7696 | L | M |
| `item replace block <target> <slots> from entity <source> <sourceSlots>` | `block-items` | yes | 4030 | L | M |
| `item replace block <target> <slots> from entity <source> <sourceSlots> <modifier>` | none | yes | 4030 | L | M |
| `item replace block <target> <slots> with <item>` | `block-items` | yes | 6434 | L | M |
| `item replace block <target> <slots> with <item> <count>` | `block-items` | yes | 6434 | L | M |
| `item replace entity <target> <slots> from block <source> <sourceSlots>` | `block-items` | yes | 7696 | L | M |
| `item replace entity <target> <slots> from block <source> <sourceSlots> <modifier>` | none | yes | 7696 | L | M |
| `item replace entity <target> <slots> from entity <source> <sourceSlots>` | `adventure-checks`, `select`, `select-mate` +3 | yes | 4030 | L | M |
| `item replace entity <target> <slots> from entity <source> <sourceSlots> <modifier>` | none | yes | 4030 | L | M |
| `item replace entity <target> <slots> with <item>` | `fox-kit`, `hopper-cart-menu`, `looting` +223 | yes | 6434 | L | M |
| `item replace entity <target> <slots> with <item> <count>` | `cure`, `hopper-cart-menu`, `vaults` +120 | yes | 6434 | L | M |
| `jfr start` | none | yes | 1690 | L | M |
| `jfr stop` | `world-commands` | yes | 333 | L | M |
| `kick <targets>` | `world-commands` | yes | 22 | L | M |
| `kick <targets> <reason>` | `world-commands` | yes | 22 | L | M |
| `kill` | `hardcore`, `select`, `select-mate` +3 | yes | 59 | L | M |
| `kill <targets>` | `raid-banner`, `rod-hooks`, `trial-spawners` +94 | yes | 59 | L | M |
| `list` | `talk`, `talk-mate`, `select` +3 | yes | 3738 | L | M |
| `list uuids` | `talk`, `talk-mate` | yes | 52 | L | M |
| `locate biome <biome>` | `flat-structures`, `flat-layers`, `flat-features` +4 | yes | 896 | L | M |
| `locate poi <poi>` | `locate-saved`, `locate` | yes | 100 | L | M |
| `locate structure <structure>` | `flat-structures`, `flat-preset`, `flat-layers` +4 | yes | 481 | L | M |
| `loot give <players> fish <loot_table> <pos>` | `world-commands` | yes | 187 | L | M |
| `loot give <players> fish <loot_table> <pos> mainhand` | none | no | 42 | L | M |
| `loot give <players> fish <loot_table> <pos> offhand` | `world-commands` | yes | 65 | L | M |
| `loot give <players> fish <loot_table> <pos> <tool>` | none | yes | 187 | L | M |
| `loot give <players> kill <target>` | `world-commands`, `loot-entity-predicates` | yes | 59 | L | M |
| `loot give <players> loot <loot_table>` | `world-commands`, `loot-predicates`, `loot-entity-predicates` +1 | yes | 1290 | L | M |
| `loot give <players> mine <pos>` | none | yes | 238 | L | M |
| `loot give <players> mine <pos> mainhand` | none | no | 42 | L | M |
| `loot give <players> mine <pos> offhand` | none | yes | 65 | L | M |
| `loot give <players> mine <pos> <tool>` | none | yes | 238 | L | M |
| `loot insert <targetPos> fish <loot_table> <pos>` | none | yes | 187 | L | M |
| `loot insert <targetPos> fish <loot_table> <pos> mainhand` | none | no | 42 | L | M |
| `loot insert <targetPos> fish <loot_table> <pos> offhand` | none | yes | 65 | L | M |
| `loot insert <targetPos> fish <loot_table> <pos> <tool>` | none | yes | 187 | L | M |
| `loot insert <targetPos> kill <target>` | none | yes | 59 | L | M |
| `loot insert <targetPos> loot <loot_table>` | `world-commands` | yes | 1290 | L | M |
| `loot insert <targetPos> mine <pos>` | none | yes | 238 | L | M |
| `loot insert <targetPos> mine <pos> mainhand` | none | no | 42 | L | M |
| `loot insert <targetPos> mine <pos> offhand` | none | yes | 65 | L | M |
| `loot insert <targetPos> mine <pos> <tool>` | none | yes | 238 | L | M |
| `loot replace block <targetPos> <slot> <count> fish <loot_table> <pos>` | none | yes | 187 | L | M |
| `loot replace block <targetPos> <slot> <count> fish <loot_table> <pos> mainhand` | none | no | 42 | L | M |
| `loot replace block <targetPos> <slot> <count> fish <loot_table> <pos> offhand` | none | yes | 65 | L | M |
| `loot replace block <targetPos> <slot> <count> fish <loot_table> <pos> <tool>` | none | yes | 187 | L | M |
| `loot replace block <targetPos> <slot> <count> kill <target>` | `world-commands` | yes | 59 | L | M |
| `loot replace block <targetPos> <slot> <count> loot <loot_table>` | `world-commands` | yes | 1290 | L | M |
| `loot replace block <targetPos> <slot> <count> mine <pos>` | none | yes | 238 | L | M |
| `loot replace block <targetPos> <slot> <count> mine <pos> mainhand` | none | no | 42 | L | M |
| `loot replace block <targetPos> <slot> <count> mine <pos> offhand` | none | yes | 65 | L | M |
| `loot replace block <targetPos> <slot> <count> mine <pos> <tool>` | none | yes | 238 | L | M |
| `loot replace block <targetPos> <slot> fish <loot_table> <pos>` | none | yes | 187 | L | M |
| `loot replace block <targetPos> <slot> fish <loot_table> <pos> mainhand` | none | no | 42 | L | M |
| `loot replace block <targetPos> <slot> fish <loot_table> <pos> offhand` | none | yes | 65 | L | M |
| `loot replace block <targetPos> <slot> fish <loot_table> <pos> <tool>` | none | yes | 187 | L | M |
| `loot replace block <targetPos> <slot> kill <target>` | none | yes | 59 | L | M |
| `loot replace block <targetPos> <slot> loot <loot_table>` | `world-commands` | yes | 1290 | L | M |
| `loot replace block <targetPos> <slot> mine <pos>` | none | yes | 238 | L | M |
| `loot replace block <targetPos> <slot> mine <pos> mainhand` | none | no | 42 | L | M |
| `loot replace block <targetPos> <slot> mine <pos> offhand` | none | yes | 65 | L | M |
| `loot replace block <targetPos> <slot> mine <pos> <tool>` | none | yes | 238 | L | M |
| `loot replace entity <entities> <slot> <count> fish <loot_table> <pos>` | none | yes | 187 | L | M |
| `loot replace entity <entities> <slot> <count> fish <loot_table> <pos> mainhand` | none | no | 42 | L | M |
| `loot replace entity <entities> <slot> <count> fish <loot_table> <pos> offhand` | none | yes | 65 | L | M |
| `loot replace entity <entities> <slot> <count> fish <loot_table> <pos> <tool>` | none | yes | 187 | L | M |
| `loot replace entity <entities> <slot> <count> kill <target>` | none | yes | 59 | L | M |
| `loot replace entity <entities> <slot> <count> loot <loot_table>` | `mob-slots`, `world-commands` | yes | 1290 | L | M |
| `loot replace entity <entities> <slot> <count> mine <pos>` | none | yes | 238 | L | M |
| `loot replace entity <entities> <slot> <count> mine <pos> mainhand` | none | no | 42 | L | M |
| `loot replace entity <entities> <slot> <count> mine <pos> offhand` | none | yes | 65 | L | M |
| `loot replace entity <entities> <slot> <count> mine <pos> <tool>` | none | yes | 238 | L | M |
| `loot replace entity <entities> <slot> fish <loot_table> <pos>` | none | yes | 187 | L | M |
| `loot replace entity <entities> <slot> fish <loot_table> <pos> mainhand` | none | no | 42 | L | M |
| `loot replace entity <entities> <slot> fish <loot_table> <pos> offhand` | none | yes | 65 | L | M |
| `loot replace entity <entities> <slot> fish <loot_table> <pos> <tool>` | none | yes | 187 | L | M |
| `loot replace entity <entities> <slot> kill <target>` | none | yes | 59 | L | M |
| `loot replace entity <entities> <slot> loot <loot_table>` | `world-commands`, `explorer-maps`, `explorer-claimed` | yes | 1290 | L | M |
| `loot replace entity <entities> <slot> mine <pos>` | none | yes | 238 | L | M |
| `loot replace entity <entities> <slot> mine <pos> mainhand` | none | no | 42 | L | M |
| `loot replace entity <entities> <slot> mine <pos> offhand` | none | yes | 65 | L | M |
| `loot replace entity <entities> <slot> mine <pos> <tool>` | none | yes | 238 | L | M |
| `loot spawn <targetPos> fish <loot_table> <pos>` | none | yes | 187 | L | M |
| `loot spawn <targetPos> fish <loot_table> <pos> mainhand` | none | no | 42 | L | M |
| `loot spawn <targetPos> fish <loot_table> <pos> offhand` | none | yes | 65 | L | M |
| `loot spawn <targetPos> fish <loot_table> <pos> <tool>` | none | yes | 187 | L | M |
| `loot spawn <targetPos> kill <target>` | `world-commands` | yes | 59 | L | M |
| `loot spawn <targetPos> loot <loot_table>` | `world-commands`, `random-sequences` | yes | 1290 | L | M |
| `loot spawn <targetPos> mine <pos>` | `world-commands` | yes | 238 | L | M |
| `loot spawn <targetPos> mine <pos> mainhand` | `world-commands` | no | 42 | L | M |
| `loot spawn <targetPos> mine <pos> offhand` | none | yes | 65 | L | M |
| `loot spawn <targetPos> mine <pos> <tool>` | `world-commands` | yes | 238 | L | M |
| `me <action>` | `talk`, `talk-mate` | yes | 705 | L | M |
| `msg <targets> <message>` | `talk`, `talk-mate`, `select` +1 | yes | 22 | L | M |
| `op <targets>` | `world-commands` | yes | 323 | L | M |
| `pardon <targets>` | `world-commands` | yes | 18 | L | M |
| `pardon-ip <target>` | `world-commands` | no | 0 | H | M |
| `particle <name>` | `world-commands` | yes | 281 | L | M |
| `particle <name> <pos>` | none | yes | 281 | L | M |
| `particle <name> <pos> <delta> <speed> <count>` | `world-commands` | yes | 281 | L | M |
| `particle <name> <pos> <delta> <speed> <count> force` | `world-commands` | yes | 97 | L | M |
| `particle <name> <pos> <delta> <speed> <count> force <viewers>` | none | yes | 97 | L | M |
| `particle <name> <pos> <delta> <speed> <count> normal` | `world-commands` | yes | 145 | L | M |
| `particle <name> <pos> <delta> <speed> <count> normal <viewers>` | `world-commands` | yes | 145 | L | M |
| `perf start` | none | yes | 1690 | L | M |
| `perf stop` | `world-commands` | yes | 333 | L | M |
| `place feature <feature>` | `place-commands` | yes | 223 | L | M |
| `place feature <feature> <pos>` | `leaves-decay`, `place-commands`, `world-commands` | yes | 223 | L | M |
| `place jigsaw <pool> <target> <max_depth>` | `place-commands` | yes | 90 | L | M |
| `place jigsaw <pool> <target> <max_depth> <position>` | `place-commands`, `place-edge`, `world-commands` | yes | 90 | L | M |
| `place structure <structure>` | `place-commands` | yes | 481 | L | M |
| `place structure <structure> <pos>` | `bastion-placed`, `trial-placed`, `place-commands` +1 | yes | 481 | L | M |
| `place template <template>` | `place-commands` | yes | 324 | L | M |
| `place template <template> <pos>` | `place-commands` | yes | 324 | L | M |
| `place template <template> <pos> <rotation>` | `place-commands`, `place-edge` | yes | 324 | L | M |
| `place template <template> <pos> <rotation> <mirror>` | `place-commands` | yes | 324 | L | M |
| `place template <template> <pos> <rotation> <mirror> <integrity>` | none | yes | 324 | L | M |
| `place template <template> <pos> <rotation> <mirror> <integrity> <seed>` | `template-loot`, `place-commands` | yes | 324 | L | M |
| `place template <template> <pos> <rotation> <mirror> <integrity> <seed> strict` | `place-commands` | yes | 92 | L | M |
| `playsound <sound>` | `world-commands` | yes | 9 | L | M |
| `playsound <sound> ambient` | none | yes | 351 | L | M |
| `playsound <sound> ambient <targets>` | none | yes | 351 | L | M |
| `playsound <sound> ambient <targets> <pos>` | `world-commands` | yes | 351 | L | M |
| `playsound <sound> ambient <targets> <pos> <volume>` | none | yes | 351 | L | M |
| `playsound <sound> ambient <targets> <pos> <volume> <pitch>` | none | yes | 351 | L | M |
| `playsound <sound> ambient <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 351 | L | M |
| `playsound <sound> block` | none | yes | 7696 | L | M |
| `playsound <sound> block <targets>` | none | yes | 7696 | L | M |
| `playsound <sound> block <targets> <pos>` | none | yes | 7696 | L | M |
| `playsound <sound> block <targets> <pos> <volume>` | none | yes | 7696 | L | M |
| `playsound <sound> block <targets> <pos> <volume> <pitch>` | `world-commands` | yes | 7696 | L | M |
| `playsound <sound> block <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 7696 | L | M |
| `playsound <sound> hostile` | none | yes | 45 | L | M |
| `playsound <sound> hostile <targets>` | none | yes | 45 | L | M |
| `playsound <sound> hostile <targets> <pos>` | none | yes | 45 | L | M |
| `playsound <sound> hostile <targets> <pos> <volume>` | none | yes | 45 | L | M |
| `playsound <sound> hostile <targets> <pos> <volume> <pitch>` | none | yes | 45 | L | M |
| `playsound <sound> hostile <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 45 | L | M |
| `playsound <sound> master` | none | no | 22 | L | M |
| `playsound <sound> master <targets>` | none | no | 22 | L | M |
| `playsound <sound> master <targets> <pos>` | none | no | 22 | L | M |
| `playsound <sound> master <targets> <pos> <volume>` | none | no | 22 | L | M |
| `playsound <sound> master <targets> <pos> <volume> <pitch>` | none | no | 22 | L | M |
| `playsound <sound> master <targets> <pos> <volume> <pitch> <minVolume>` | none | no | 22 | L | M |
| `playsound <sound> music` | none | yes | 22 | L | M |
| `playsound <sound> music <targets>` | none | yes | 22 | L | M |
| `playsound <sound> music <targets> <pos>` | none | yes | 22 | L | M |
| `playsound <sound> music <targets> <pos> <volume>` | none | yes | 22 | L | M |
| `playsound <sound> music <targets> <pos> <volume> <pitch>` | none | yes | 22 | L | M |
| `playsound <sound> music <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 22 | L | M |
| `playsound <sound> neutral` | none | yes | 37 | L | M |
| `playsound <sound> neutral <targets>` | none | yes | 37 | L | M |
| `playsound <sound> neutral <targets> <pos>` | `world-commands` | yes | 37 | L | M |
| `playsound <sound> neutral <targets> <pos> <volume>` | none | yes | 37 | L | M |
| `playsound <sound> neutral <targets> <pos> <volume> <pitch>` | none | yes | 37 | L | M |
| `playsound <sound> neutral <targets> <pos> <volume> <pitch> <minVolume>` | `world-commands` | yes | 37 | L | M |
| `playsound <sound> player` | none | yes | 9859 | L | M |
| `playsound <sound> player <targets>` | none | yes | 9859 | L | M |
| `playsound <sound> player <targets> <pos>` | none | yes | 9859 | L | M |
| `playsound <sound> player <targets> <pos> <volume>` | none | yes | 9859 | L | M |
| `playsound <sound> player <targets> <pos> <volume> <pitch>` | none | yes | 9859 | L | M |
| `playsound <sound> player <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 9859 | L | M |
| `playsound <sound> record` | none | yes | 378 | L | M |
| `playsound <sound> record <targets>` | none | yes | 378 | L | M |
| `playsound <sound> record <targets> <pos>` | none | yes | 378 | L | M |
| `playsound <sound> record <targets> <pos> <volume>` | none | yes | 378 | L | M |
| `playsound <sound> record <targets> <pos> <volume> <pitch>` | none | yes | 378 | L | M |
| `playsound <sound> record <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 378 | L | M |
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
| `playsound <sound> weather` | none | yes | 193 | L | M |
| `playsound <sound> weather <targets>` | none | yes | 193 | L | M |
| `playsound <sound> weather <targets> <pos>` | none | yes | 193 | L | M |
| `playsound <sound> weather <targets> <pos> <volume>` | none | yes | 193 | L | M |
| `playsound <sound> weather <targets> <pos> <volume> <pitch>` | none | yes | 193 | L | M |
| `playsound <sound> weather <targets> <pos> <volume> <pitch> <minVolume>` | none | yes | 193 | L | M |
| `posteffect add <targets> <posteffect>` | `world-commands` | yes | 1932 | L | M |
| `posteffect clear <targets>` | `world-commands` | yes | 522 | L | M |
| `posteffect list <target>` | `world-commands` | yes | 3738 | L | M |
| `posteffect remove <targets> <posteffect>` | `world-commands` | yes | 1400 | L | M |
| `random reset *` | `random-reset`, `random-sequences` | yes | 133 | L | M |
| `random reset * <seed>` | `random-reset` | yes | 133 | L | M |
| `random reset * <seed> <includeWorldSeed>` | `random-reset` | yes | 133 | L | M |
| `random reset * <seed> <includeWorldSeed> <includeSequenceId>` | `random-reset`, `random-sequences` | yes | 133 | L | M |
| `random reset <sequence>` | `random-reset`, `random-sequences` | yes | 133 | L | M |
| `random reset <sequence> <seed>` | `random-reset`, `random-sequences` | yes | 133 | L | M |
| `random reset <sequence> <seed> <includeWorldSeed>` | `random-reset`, `random-sequences` | yes | 133 | L | M |
| `random reset <sequence> <seed> <includeWorldSeed> <includeSequenceId>` | `random-reset`, `random-sequences` | yes | 133 | L | M |
| `random roll <range>` | `talk`, `talk-mate` | yes | 419 | L | M |
| `random roll <range> <sequence>` | `random-reset`, `random-sequences` | yes | 419 | L | M |
| `random value <range>` | `talk`, `talk-mate`, `select` +5 | yes | 5326 | L | M |
| `random value <range> <sequence>` | `random-reset`, `random-sequences` | yes | 5326 | L | M |
| `recipe give <targets> *` | `world-commands` | yes | 201 | L | M |
| `recipe give <targets> <recipe>` | `limited-crafting`, `adv-tags`, `picks` +2 | yes | 201 | L | M |
| `recipe take <targets> *` | `limited-crafting`, `world-commands` | yes | 2086 | L | M |
| `recipe take <targets> <recipe>` | `world-commands` | yes | 2086 | L | M |
| `reload` | `select`, `select-mate` | yes | 42 | L | M |
| `return fail` | `select`, `select-mate` | yes | 2163 | L | M |
| `return run → a command` | `select`, `select-mate`, `world-commands` | yes | 915 | L | M |
| `return <value>` | `select`, `select-mate` | yes | 33340 | L | M |
| `ride <target> dismount` | `boat-dry-player`, `player-steered-splash`, `boat-shrieker` +6 | yes | 13 | L | M |
| `ride <target> mount <vehicle>` | `markers`, `mannequin-riders`, `boat-dry-player` +11 | yes | 64 | L | M |
| `rotate <target> facing entity <facingEntity>` | none | yes | 4030 | L | M |
| `rotate <target> facing entity <facingEntity> <facingAnchor>` | `world-commands` | yes | 4030 | L | M |
| `rotate <target> facing <facingLocation>` | `world-commands` | yes | 812 | L | M |
| `rotate <target> <rotation>` | `world-commands` | yes | 27 | L | M |
| `save-all` | `world-commands` | no | 0 | H | M |
| `save-all flush` | `world-commands` | yes | 61 | L | M |
| `save-off` | `world-commands` | no | 0 | H | M |
| `save-on` | `world-commands` | no | 0 | H | M |
| `say <message>` | `score-compare`, `item-functions`, `markers` +10 | yes | 132 | L | M |
| `schedule clear <function>` | `select`, `select-mate` | yes | 522 | L | M |
| `schedule function <function> <time>` | `select`, `select-mate` | yes | 253 | L | M |
| `schedule function <function> <time> append` | `select`, `select-mate` | yes | 28 | L | M |
| `schedule function <function> <time> replace` | none | yes | 115 | L | M |
| `scoreboard objectives add <objective> <criteria>` | `score-compare`, `command-blocks`, `select` +6 | yes | 1932 | L | M |
| `scoreboard objectives add <objective> <criteria> <displayName>` | `select`, `select-mate` | yes | 1932 | L | M |
| `scoreboard objectives list` | `select`, `select-mate` | yes | 3738 | L | M |
| `scoreboard objectives modify <objective> displayautoupdate <value>` | `select`, `select-mate` | yes | 3 | L | M |
| `scoreboard objectives modify <objective> displayname <displayName>` | `select`, `select-mate` | yes | 4 | L | M |
| `scoreboard objectives modify <objective> numberformat` | none | yes | 6 | L | M |
| `scoreboard objectives modify <objective> numberformat blank` | none | yes | 35 | L | M |
| `scoreboard objectives modify <objective> numberformat fixed <contents>` | none | yes | 269 | L | M |
| `scoreboard objectives modify <objective> numberformat styled <style>` | `select`, `select-mate` | yes | 18 | L | M |
| `scoreboard objectives modify <objective> rendertype hearts` | `select`, `select-mate` | yes | 61 | L | M |
| `scoreboard objectives modify <objective> rendertype integer` | none | no | 103 | L | M |
| `scoreboard objectives remove <objective>` | `select`, `select-mate`, `world-commands` | yes | 1400 | L | M |
| `scoreboard objectives setdisplay <slot>` | `select`, `select-mate` | yes | 4 | L | M |
| `scoreboard objectives setdisplay <slot> <objective>` | `command-blocks`, `select`, `select-mate` | yes | 4 | L | M |
| `scoreboard players add <targets> <objective> <score>` | `select`, `select-mate`, `entity-commands` | yes | 1932 | L | M |
| `scoreboard players display name <targets> <objective>` | none | yes | 7925 | L | M |
| `scoreboard players display name <targets> <objective> <name>` | `select`, `select-mate` | yes | 7925 | L | M |
| `scoreboard players display numberformat <targets> <objective>` | none | yes | 6 | L | M |
| `scoreboard players display numberformat <targets> <objective> blank` | none | yes | 35 | L | M |
| `scoreboard players display numberformat <targets> <objective> fixed <contents>` | `select`, `select-mate` | yes | 269 | L | M |
| `scoreboard players display numberformat <targets> <objective> styled <style>` | none | yes | 18 | L | M |
| `scoreboard players enable <targets> <objective>` | `select`, `select-mate` | yes | 54 | L | M |
| `scoreboard players get <target> <objective>` | `score-compare`, `command-blocks`, `select` +1 | yes | 851 | L | M |
| `scoreboard players list` | `select`, `select-mate`, `entity-commands` | yes | 3738 | L | M |
| `scoreboard players list <target>` | `select`, `select-mate`, `entity-commands` | yes | 3738 | L | M |
| `scoreboard players operation <targets> <targetObjective> <operation> <source> <sourceObjective>` | `select`, `select-mate` | yes | 206 | L | M |
| `scoreboard players remove <targets> <objective> <score>` | `select`, `select-mate` | yes | 1400 | L | M |
| `scoreboard players reset <targets>` | `select`, `select-mate` | yes | 133 | L | M |
| `scoreboard players reset <targets> <objective>` | `select`, `select-mate` | yes | 133 | L | M |
| `scoreboard players set <targets> <objective> <score>` | `score-compare`, `select`, `select-mate` +6 | yes | 2694 | L | M |
| `seed` | `world-commands` | yes | 1459 | L | M |
| `setblock <pos> <block>` | `eaten`, `sculk-eaten`, `farmland-dry` +250 | yes | 15 | L | M |
| `setblock <pos> <block> destroy` | `mushroom-blocks`, `nether-vines`, `menu-destroy` +9 | yes | 39 | L | M |
| `setblock <pos> <block> keep` | `select`, `select-mate` | yes | 656 | L | M |
| `setblock <pos> <block> replace` | `lectern-take`, `lectern-menu` | yes | 115 | L | M |
| `setblock <pos> <block> strict` | `select`, `select-mate` | yes | 92 | L | M |
| `setidletimeout <minutes>` | `world-commands` | yes | 8 | L | M |
| `setworldspawn` | `world-commands` | yes | 5 | L | M |
| `setworldspawn <pos>` | `world-commands` | yes | 5 | L | M |
| `setworldspawn <pos> <rotation>` | `world-commands` | yes | 5 | L | M |
| `spawnpoint` | `select`, `select-mate` | yes | 7 | L | M |
| `spawnpoint <targets>` | `select`, `select-mate` | yes | 7 | L | M |
| `spawnpoint <targets> <pos>` | `select`, `select-mate`, `end` | yes | 7 | L | M |
| `spawnpoint <targets> <pos> <rotation>` | `select`, `select-mate` | yes | 7 | L | M |
| `spectate` | `world-commands` | yes | 10 | L | M |
| `spectate <target>` | `world-commands` | yes | 10 | L | M |
| `spectate <target> <player>` | none | yes | 10 | L | M |
| `spreadplayers <center> <spreadDistance> <maxRange> <respectTeams> <targets>` | `world-commands` | yes | 15 | L | M |
| `spreadplayers <center> <spreadDistance> <maxRange> under <maxHeight> <respectTeams> <targets>` | `world-commands` | yes | 677 | L | M |
| `stop` | `armadillo`, `swim`, `glide` +1 | yes | 333 | L | M |
| `stopsound <targets>` | `world-commands` | yes | 10 | L | M |
| `stopsound <targets> * <sound>` | `world-commands` | yes | 10 | L | M |
| `stopsound <targets> ambient` | none | yes | 351 | L | M |
| `stopsound <targets> ambient <sound>` | none | yes | 351 | L | M |
| `stopsound <targets> block` | `world-commands` | yes | 7696 | L | M |
| `stopsound <targets> block <sound>` | none | yes | 7696 | L | M |
| `stopsound <targets> hostile` | none | yes | 45 | L | M |
| `stopsound <targets> hostile <sound>` | none | yes | 45 | L | M |
| `stopsound <targets> master` | none | no | 22 | L | M |
| `stopsound <targets> master <sound>` | none | no | 22 | L | M |
| `stopsound <targets> music` | none | yes | 22 | L | M |
| `stopsound <targets> music <sound>` | none | yes | 22 | L | M |
| `stopsound <targets> neutral` | none | yes | 37 | L | M |
| `stopsound <targets> neutral <sound>` | none | yes | 37 | L | M |
| `stopsound <targets> player` | none | yes | 9859 | L | M |
| `stopsound <targets> player <sound>` | none | yes | 9859 | L | M |
| `stopsound <targets> record` | none | yes | 378 | L | M |
| `stopsound <targets> record <sound>` | `world-commands` | yes | 378 | L | M |
| `stopsound <targets> ui` | none | no | 12 | L | M |
| `stopsound <targets> ui <sound>` | none | no | 12 | L | M |
| `stopsound <targets> voice` | none | yes | 17 | L | M |
| `stopsound <targets> voice <sound>` | none | yes | 17 | L | M |
| `stopsound <targets> weather` | none | yes | 193 | L | M |
| `stopsound <targets> weather <sound>` | none | yes | 193 | L | M |
| `stopwatch create <id>` | `world-commands` | yes | 220 | L | M |
| `stopwatch query <id>` | `world-commands` | yes | 106 | L | M |
| `stopwatch query <id> <scale>` | none | yes | 106 | L | M |
| `stopwatch remove <id>` | `world-commands` | yes | 1400 | L | M |
| `stopwatch restart <id>` | `world-commands` | yes | 9 | L | M |
| `summon <entity>` | `select`, `select-mate` | yes | 46 | L | M |
| `summon <entity> <pos>` | `rod-hooks`, `pack-enchantments`, `cart-droppers` +209 | yes | 46 | L | M |
| `summon <entity> <pos> <nbt>` | `requeue`, `cure`, `cure-kept` +394 | yes | 46 | L | M |
| `swing` | `world-commands` | yes | 85 | L | M |
| `swing <targets>` | `world-commands` | yes | 85 | L | M |
| `swing <targets> mainhand` | none | no | 42 | L | M |
| `swing <targets> mainhand <animation>` | `world-commands` | no | 42 | L | M |
| `swing <targets> mainhand <animation> <duration>` | `world-commands` | no | 42 | L | M |
| `swing <targets> offhand` | none | yes | 65 | L | M |
| `swing <targets> offhand <animation>` | none | yes | 65 | L | M |
| `swing <targets> offhand <animation> <duration>` | `world-commands` | yes | 65 | L | M |
| `tag <targets> add <name>` | `entity-tags`, `world-commands` | yes | 1932 | L | M |
| `tag <targets> list` | `entity-tags`, `entity-nbt`, `entity-data` | yes | 3738 | L | M |
| `tag <targets> remove <name>` | `entity-tags`, `world-commands` | yes | 1400 | L | M |
| `team add <team>` | `sweep-pets`, `shulker-team`, `team-allies` +5 | yes | 1932 | L | M |
| `team add <team> <displayName>` | `world-commands` | yes | 1932 | L | M |
| `team empty <team>` | `world-commands` | yes | 981 | L | M |
| `team join <team>` | `world-commands` | yes | 209 | L | M |
| `team join <team> <members>` | `sweep-pets`, `shulker-team`, `team-allies` +5 | yes | 209 | L | M |
| `team leave <members>` | `team-allies`, `wolf-team`, `world-commands` | yes | 92 | L | M |
| `team list` | `world-commands` | yes | 3738 | L | M |
| `team list <team>` | `world-commands` | yes | 3738 | L | M |
| `team modify <team> collisionRule always` | none | yes | 186 | L | M |
| `team modify <team> collisionRule never` | none | yes | 367 | L | M |
| `team modify <team> collisionRule pushOtherTeams` | none | no | 3 | L | M |
| `team modify <team> collisionRule pushOwnTeam` | `world-commands` | yes | 3 | L | M |
| `team modify <team> color reset` | `world-commands` | yes | 133 | L | M |
| `team modify <team> color <value>` | `world-commands` | yes | 549 | L | M |
| `team modify <team> deathMessageVisibility always` | none | yes | 186 | L | M |
| `team modify <team> deathMessageVisibility hideForOtherTeams` | none | yes | 5 | L | M |
| `team modify <team> deathMessageVisibility hideForOwnTeam` | none | no | 5 | L | M |
| `team modify <team> deathMessageVisibility never` | `world-commands` | yes | 367 | L | M |
| `team modify <team> displayName <displayName>` | `world-commands` | yes | 13 | L | M |
| `team modify <team> friendlyFire <allowed>` | `team-allies`, `world-commands` | yes | 2 | M | M |
| `team modify <team> nametagVisibility always` | none | yes | 186 | L | M |
| `team modify <team> nametagVisibility hideForOtherTeams` | `world-commands` | yes | 5 | L | M |
| `team modify <team> nametagVisibility hideForOwnTeam` | none | no | 5 | L | M |
| `team modify <team> nametagVisibility never` | none | yes | 367 | L | M |
| `team modify <team> prefix <prefix>` | `world-commands` | yes | 100 | L | M |
| `team modify <team> seeFriendlyInvisibles <allowed>` | `world-commands` | yes | 6 | L | M |
| `team modify <team> suffix <suffix>` | `world-commands` | yes | 56 | L | M |
| `team remove <team>` | `world-commands` | yes | 1400 | L | M |
| `teammsg <message>` | `talk`, `talk-mate` | yes | 8 | L | M |
| `teleport <destination>` | `select`, `select-mate` | yes | 150 | L | M |
| `teleport <location>` | `select`, `select-mate`, `entity-tp` | yes | 150 | L | M |
| `teleport <targets> <destination>` | `select`, `select-mate`, `entity-commands` +1 | yes | 150 | L | M |
| `teleport <targets> <location>` | `requeue`, `farmland-dry`, `spawners` +88 | yes | 150 | L | M |
| `teleport <targets> <location> facing entity <facingEntity>` | `select`, `select-mate` | yes | 4030 | L | M |
| `teleport <targets> <location> facing entity <facingEntity> <facingAnchor>` | `select`, `select-mate`, `entity-commands` +1 | yes | 4030 | L | M |
| `teleport <targets> <location> facing <facingLocation>` | `select`, `select-mate`, `entity-tp` | yes | 812 | L | M |
| `teleport <targets> <location> <rotation>` | `multiface-faces`, `adventure-checks`, `arrow-thorns` +64 | yes | 150 | L | M |
| `tell → msg` | `talk`, `talk-mate` | yes | 92 | L | M |
| `tellraw <targets> <message>` | `bastion-placed`, `trial-placed`, `thunder` +6 | yes | 8 | L | M |
| `test clearall` | `place-commands` | no | 3 | L | M |
| `test clearall <radius>` | `place-commands` | no | 3 | L | M |
| `test clearthat` | `place-commands` | no | 3 | L | M |
| `test clearthese` | `place-commands` | no | 3 | L | M |
| `test create <id>` | `place-commands` | yes | 220 | L | M |
| `test create <id> <width>` | `place-commands` | yes | 220 | L | M |
| `test create <id> <width> <height> <depth>` | none | yes | 220 | L | M |
| `test locate <tests>` | `place-commands`, `test-suggestions` | yes | 78 | L | M |
| `test pos` | `place-commands` | yes | 3053 | L | M |
| `test pos <var>` | none | yes | 3053 | L | M |
| `test resetclosest` | `place-commands` | no | 3 | L | M |
| `test resetthat` | none | no | 3 | L | M |
| `test resetthese` | `place-commands` | no | 3 | L | M |
| `test run <tests>` | `place-commands` | yes | 915 | L | M |
| `test run <tests> <numberOfTimes>` | `place-commands` | yes | 915 | L | M |
| `test run <tests> <numberOfTimes> <untilFailed>` | none | yes | 915 | L | M |
| `test run <tests> <numberOfTimes> <untilFailed> <rotationSteps>` | none | yes | 915 | L | M |
| `test run <tests> <numberOfTimes> <untilFailed> <rotationSteps> <testsPerRow>` | none | yes | 915 | L | M |
| `test runclosest` | `place-commands` | yes | 3 | L | M |
| `test runclosest <numberOfTimes>` | none | yes | 3 | L | M |
| `test runclosest <numberOfTimes> <untilFailed>` | none | yes | 3 | L | M |
| `test runfailed` | `place-commands` | yes | 3 | L | M |
| `test runfailed <numberOfTimes>` | none | yes | 3 | L | M |
| `test runfailed <numberOfTimes> <untilFailed>` | none | yes | 3 | L | M |
| `test runfailed <numberOfTimes> <untilFailed> <rotationSteps>` | none | yes | 3 | L | M |
| `test runfailed <numberOfTimes> <untilFailed> <rotationSteps> <testsPerRow>` | none | yes | 3 | L | M |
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
| `test stop` | `place-commands` | yes | 333 | L | M |
| `test verify <tests>` | `test-suggestions` | no | 27 | L | M |
| `tick freeze` | `world-commands` | yes | 47 | L | M |
| `tick query` | none | yes | 106 | L | M |
| `tick rate <rate>` | `world-commands` | yes | 128 | L | M |
| `tick sprint stop` | `world-commands` | yes | 333 | L | M |
| `tick sprint <time>` | none | yes | 84 | L | M |
| `tick step` | `world-commands` | yes | 734 | L | M |
| `tick step stop` | `world-commands` | yes | 333 | L | M |
| `tick step <time>` | `world-commands` | yes | 734 | L | M |
| `tick unfreeze` | `world-commands` | yes | 3 | L | M |
| `time add <time>` | `select`, `select-mate` | yes | 1932 | L | M |
| `time of <clock> add <time>` | none | yes | 1932 | L | M |
| `time of <clock> pause` | none | yes | 29 | L | M |
| `time of <clock> query time` | `select`, `select-mate` | yes | 1209 | L | M |
| `time of <clock> query <timeline>` | `select`, `select-mate` | yes | 106 | L | M |
| `time of <clock> query <timeline> repetition` | none | no | 8 | L | M |
| `time of <clock> rate <rate>` | none | yes | 128 | L | M |
| `time of <clock> resume` | none | yes | 7 | L | M |
| `time of <clock> set <time>` | `select`, `select-mate` | yes | 2694 | L | M |
| `time of <clock> set <timemarker>` | none | yes | 2694 | L | M |
| `time pause` | `select`, `select-mate` | yes | 29 | L | M |
| `time query gametime` | `select`, `select-mate`, `world-commands` | no | 4 | L | M |
| `time query time` | `select`, `select-mate` | yes | 1209 | L | M |
| `time query <timeline>` | `preset-debug`, `select`, `select-mate` | yes | 106 | L | M |
| `time query <timeline> repetition` | `select`, `select-mate` | no | 8 | L | M |
| `time rate <rate>` | `select`, `select-mate` | yes | 128 | L | M |
| `time resume` | `select`, `select-mate` | yes | 7 | L | M |
| `time set <time>` | `cure`, `cure-kept`, `fox-eat` +342 | yes | 2694 | L | M |
| `time set <timemarker>` | none | yes | 2694 | L | M |
| `title <targets> actionbar <title>` | `select`, `select-mate` | yes | 3 | L | M |
| `title <targets> clear` | `select`, `select-mate` | yes | 522 | L | M |
| `title <targets> reset` | `select`, `select-mate` | yes | 133 | L | M |
| `title <targets> subtitle <title>` | `select`, `select-mate` | yes | 5 | L | M |
| `title <targets> times <fadeIn> <stay> <fadeOut>` | `select`, `select-mate` | yes | 314 | L | M |
| `title <targets> title <title>` | `select`, `select-mate` | yes | 166 | L | M |
| `tm → teammsg` | none | no | 13 | L | M |
| `tp → teleport` | `requeue`, `farmland-dry`, `spawners` +148 | yes | 169 | L | M |
| `transfer <hostname>` | none | yes | 7 | L | M |
| `transfer <hostname> <port>` | none | yes | 7 | L | M |
| `transfer <hostname> <port> <players>` | `world-commands` | yes | 7 | L | M |
| `trigger <objective>` | `talk`, `talk-mate`, `select` +1 | yes | 202 | L | M |
| `trigger <objective> add <value>` | none | yes | 1932 | L | M |
| `trigger <objective> set <value>` | none | yes | 2694 | L | M |
| `version` | none | yes | 362 | L | M |
| `w → msg` | none | no | 3230 | L | M |
| `waypoint list` | `mob-waypoints`, `world-commands` | yes | 3738 | L | M |
| `waypoint modify <waypoint> color <color>` | `mob-waypoints`, `world-commands` | yes | 549 | L | M |
| `waypoint modify <waypoint> color hex <color>` | `world-commands` | no | 93 | L | M |
| `waypoint modify <waypoint> color reset` | none | yes | 133 | L | M |
| `waypoint modify <waypoint> style reset` | `world-commands` | yes | 133 | L | M |
| `waypoint modify <waypoint> style set <style>` | `world-commands` | yes | 2694 | L | M |
| `weather clear` | `talk`, `talk-mate`, `snow-ice` +5 | yes | 522 | L | M |
| `weather clear <duration>` | `fire-spread`, `weather-cycle` | yes | 522 | L | M |
| `weather rain` | `item-functions` | yes | 151 | L | M |
| `weather rain <duration>` | `snow-ice`, `weather-cycle`, `select` +1 | yes | 151 | L | M |
| `weather thunder` | none | yes | 103 | L | M |
| `weather thunder <duration>` | `weather-cycle`, `thunder`, `select` +2 | yes | 103 | L | M |
| `whitelist add <targets>` | `world-commands` | yes | 1932 | L | M |
| `whitelist list` | `world-commands` | yes | 3738 | L | M |
| `whitelist off` | `world-commands` | yes | 1170 | L | M |
| `whitelist on` | `world-commands` | yes | 4111 | L | M |
| `whitelist reload` | `world-commands` | yes | 42 | L | M |
| `whitelist remove <targets>` | `world-commands` | yes | 1400 | L | M |
| `worldborder add <distance>` | none | yes | 1932 | L | M |
| `worldborder add <distance> <time>` | `border-hurt`, `world-commands` | yes | 1932 | L | M |
| `worldborder center <pos>` | `border-hurt`, `border-paths`, `world-commands` | yes | 401 | L | M |
| `worldborder damage amount <damagePerBlock>` | `border-hurt`, `world-commands` | yes | 745 | L | M |
| `worldborder damage buffer <distance>` | `border-hurt`, `world-commands` | yes | 106 | L | M |
| `worldborder get` | `border-hurt`, `world-commands` | yes | 851 | L | M |
| `worldborder set <distance>` | `border-hurt`, `charge-blocks`, `border-paths` +1 | yes | 2694 | L | M |
| `worldborder set <distance> <time>` | `border-hurt` | yes | 2694 | L | M |
| `worldborder warning distance <distance>` | `border-hurt`, `world-commands` | yes | 624 | L | M |
| `worldborder warning time <time>` | `world-commands` | yes | 1209 | L | M |
| `xp → experience` | `enchanting`, `anvil`, `loot-predicates` | yes | 64 | L | M |
