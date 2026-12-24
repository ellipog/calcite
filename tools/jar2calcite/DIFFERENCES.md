# Known differences from Paper

What a converted plugin gets that a running Paper 26.4.1 was recorded to do otherwise, and what the same would take.

## Items and their metas in a configuration

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A fault in the SNBT under `PublicBukkitValues` is logged with the words and the position of Mojang's parser. | The same exception is logged and the meta is null as there, but the class, the words and the position of its cause are those of Calx's `std.nbt`. | An SNBT parser of the library's own that finds its faults where Mojang's does, in every plugin that reads items from a configuration. |
| `1e400` under `PublicBukkitValues` is read as the text `1`. | It's a fault, since it's too big for a double, and the meta is null. | The same parser. |
| An `internal` with the data of another block entity than the item's block logs an `IllegalStateException` that starts with "Invalid block entity". | The item is the same, and nothing is logged. | The text of the block and of the class of its block entity, for one line on the console. |
| The components a meta says an item hasn't any more are after the others, in an order that isn't the one they were taken away in. | They're after the others too, in the order they were taken away in. | A recording of more than one start, to find what decides it. It could be a number the JVM gives each object, which nothing can repeat. |
| In an item's bytes, its components are in an order that isn't defined, such as a sword's enchantments and then its name. | They can be in another one, such as the name and then the enchantments. Each server reads what the other wrote, so only a plugin that compares the bytes themselves would see it. | A recording of more than one start, to find what decides it. |
| In an item's bytes, the keys of a `block_entity_data` with one more key than its `id` have the `id` last. | The `id` is first there. The NBT is the same. | The steps Minecraft takes between the compound it keeps and the one it writes. |

## Menus and inventories

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A player has places 41 and 42 for what's worn on the body and for a saddle, and keeps what a plugin puts there. | They're there and always empty. | The server having those two for players. |
| `getItem` of an inventory a plugin made gives another object for the same place each time. | It gives the same one until something else is there. Both change what's in the inventory. | Another object for each call, of which a menu's listeners make a lot. |
| An inventory made of the type `CRAFTER` is shown in a menu of 10 slots, whose last is what would come out. | It's shown with its 9, and what comes out is nowhere, as nothing does. | A second inventory around the plugin's for as long as it's shown. |
| `MenuType.JUKEBOX` opens a chest's menu of 27 slots. | It has the one slot a jukebox has. | Somebody who wants it. |
| Textures count as signed when Mojang's key says so. | They do when the signature is as long as Mojang's are. | Mojang's key and RSA with SHA-1. |

## The server itself

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `Runtime.halt` ends the server at once, and nothing since the last save is kept. | The server saves and stops, as `System.exit` and `Bukkit.shutdown()` have it do. | Nothing: nobody is helped by a world that isn't saved. |
| What a client asks for, such as a step or a hit, is done as it arrives, between two ticks. | It's done at the start of the next tick, so what comes of it, such as a footstep's sound, can come one tick later. | The server taking what clients send between its ticks. |
| A line that a plugin writes with a `java.util.logging` logger of its own has only that logger's name in front of it, such as `[Shop-Debug]`. | It has the plugin's ID before that, as every line of a plugin's has. | Nothing: the log says whose line it is. |
| A player a plugin gives a profile without a name in `AsyncPlayerPreLoginEvent` comes in with an empty name. | They're turned away and told why, and the log names the plugin. | A name no player can have would have to pass everywhere a name is used. |
| Before a player goes through a portal into the End, `PortalCreateEvent` comes with `END_PLATFORM` and no blocks, ahead of `PlayerPortalEvent`. | `PlayerPortalEvent` comes first. `PortalCreateEvent` comes after it, and only if the platform changes. | Asking about the platform before it is known whether the player goes. |
| A plugin gets to every other plugin's objects and classes, and `getPlugin` finds them all. | It gets to those of the plugins in its bundle, and for the rest `getPlugin` gives null. The converter's `--each` puts those that need each other into one bundle, and says of each other plugin in the folder that one can use how to have it there too. | One Java machine for all plugins, which would then share their time and memory and stop together. |
| Plugins share the server's memory and time, and one that takes too much of either holds up the server or ends it. | The plugins of one bundle share a limit for each. The one that's stopped for it stops the whole bundle's call, and the log and the report say which plugin ran and which had taken the most of the call's time. | Limits for each plugin of a bundle, whose objects all lie in one memory. |
| A help topic factory that throws keeps the server from starting: the exception ends it with a crash report. | It's logged with the plugin's name, and the command goes without a topic. | Nothing: nobody is helped by a server that doesn't start. |
| `/help` shows the help map: its index in pages, and a topic by its name. | `/help` is the server's own, which lists the commands whoever asks may use. Plugins read and change the help map as on Paper, but nobody sees it there. | Nothing: the server keeps its own `/help`. |
| A factory for `Command`, `BukkitCommand` or `CommandExecutor` is asked for the server's own commands too. | It's asked for plugins' commands only. The server's own have topics as Paper makes them. | A `Command` object for each of the server's own commands. |
| With no command running, as in a handler of a click or a scheduled task, `dispatchCommand` and `performCommand` run a command before they return. | They do too, but not always. If a plugin listens to something the command sets off, such as `PlayerTeleportEvent` for `/tp`, or intercepts packets, or the command belongs to a plugin outside the bundle, it runs once the plugin's call is over. So it does in the handlers of damage, healing, effects and experience, and as a player leaves. The answer is the same, and the log says at debug level which command waited and why, once for each. | Letting the server call plugins while a call waits, the calling one too (D2905). |
| `/say` by a sender from `Bukkit.createCommandSender` starts with `[FeedbackForwardingSender]`. | It starts with `[Server]`. | A name for such a sender in the server. None of the 170 plugins looked at makes one. |
| An arrow stopped with a shield adds what it would have hurt to `DAMAGE_BLOCKED_BY_SHIELD` twice. | It's added once, as in the game. | Nothing: the statistic would be wrong. |
| `PlayerTrackEntityEvent` comes before a client is shown an entity, in the middle of the tick. | It comes as the tick ends, and the entity is shown then, as it is by that time. One that's gone by then has no event and isn't shown. | An event in the middle of each level's look at who sees what. |
| An entity whose `PlayerTrackEntityEvent` is refused still has its own updates sent to the client, which doesn't know it. | Nothing is sent of it. | Nothing: no client does anything with them. |
| As a player leaves, `PlayerUntrackEntityEvent` comes for each entity they saw, and for them with each player who saw them. | It doesn't come then. `PlayerQuitEvent` does. | Telling of both once the player is gone. |
| `PlayerKickEvent` comes inside `kick()`. | It comes once the plugin's call is over, as a kick can only be done then. | Letting the server call plugins while a call waits (D2905). |
| `PlayerStatisticIncrementEvent` comes in the middle of what's counted: `MOB_KILLS` before the dead mob's drops are there. | It comes as the player's tick ends, in the same tick. What's cancelled is taken back all the same. `LEAVE_GAME` isn't told. | An event in the middle of everything the server counts, some of it while the player is out of their level. |
| Events about an advancement or a recipe a plugin gives or takes come while the plugin's call runs. This is assumed, not recorded yet. | The change is made once the call is over, so `PlayerAdvancementDoneEvent`, `PlayerRecipeDiscoverEvent` and the like come after it. What the call answers is the same. | Letting the server ask plugins in the middle of a call of one of them. |
| The predicate of a `PotionMix` is asked every tick a brewing stand works. | It's asked once a second for each stack, sooner when the stack changes and again as a brew ends, so one that changes its mind for the same stack is heard up to a second late. | Asking plugins every tick for each stand whose bottles or ingredient such a mix could take. |
| `PluginManager.loadPlugin(File)` and `loadPlugins(File)` load the plugins of jars while the server runs. | They load none. The first throws the `InvalidPluginException` Paper has for a jar without a plugin, the other gives an empty array, and the log says for each jar that it has to be converted first. | A converter in the server, or a file of the same plugin that's converted already beside the jar. |
| `AsyncServerDataFixerRemoveBlockEntityEvent` tells a plugin of a block entity that's left out as a chunk of an older version is brought up to date. | The class is there, and nobody is told of one. | An event of Calcite's own for it, from where it reads such a chunk. |
| `EntityCompostItemEvent` comes for each seed a farmer puts in a composter, and a handler can cancel it or say whether it adds a layer. This is assumed, not recorded yet. | It comes for what a player puts in, and `CompostItemEvent` for a hopper's. A farmer's seeds go in without either event. | A villager's turn putting off what it does to a composter until the server can ask, and going on with the answer. The seeds it has left, the layers and the numbers drawn have to come out as they do now where no plugin listens. |
| `getPermission("minecraft.command.time")` and the like find the permissions Paper has itself, in every plugin. | They do in a plugin that also goes through all permissions, or has an object of its own for what a player may. In any other it's null, and `hasPermission("minecraft.command.help")` and the like, which Paper gives everybody, are true for operators alone. The server goes by these permissions either way (D2927). | Paper's 120 permissions in every plugin that asks for one, where almost all of them ask for their own. |
| Only operators have `/list` and `/random`, whose permissions a plugin can give. | Everybody has them, as in Minecraft, until a plugin says something of their permissions for a player. | Taking them from everybody on a server with a converted plugin. |
| As a player joins, comes back to life or changes worlds, the server works out twice which commands they have, so a check in a command's `requires` is asked twice. | It's asked once. | Nothing: no player sees it. |
| A `MaterialSetTag` with tests of its own also asks them about the `LEGACY_` materials, and has 463 more in `getAllPossibleValues`. | It asks them about today's materials only. | Carrying the names from before 1.13 in every plugin that makes such a tag. |

## Worlds

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| In `onLoad` `getWorlds()` is empty as the server starts, and has every world after a reload. | It's empty after a reload too. `onEnable` finds the worlds as on Paper: none for a plugin with `load: STARTUP` as the server starts, all of them otherwise. | The plugin interface letting a plugin ask for the worlds while it's being loaded. |
| `createWorld` throws an `IllegalStateException`, "Cannot create additional worlds on STARTUP", as the server starts, and an `IllegalArgumentException`, "Cannot create a world with key … and name … one (or both) already match a world that exists", for a name that's taken. | Both are the same. The one while worlds are ticked, "Cannot create a world while worlds are being ticked", is assumed, not recorded yet. Where Calcite itself can't make or read the world, it throws an `IllegalStateException`, "Cannot create the world NAME: " and why. That's so with `record-inputs=true`, in a replay, for a world that a storage provider kept, and for files it can't read. | Opening worlds in a recording, and a recording of what Paper says of files it can't read. |
| A world that's closed and opened again is another `World`, and one a plugin kept from before counts as closed. | It's the same `World`, which works again. | Nothing: it only keeps a plugin from an error. |
| A world that's opened again takes the environment the plugin gives, and keeps its seed. `new WorldCreator("world_nether")` without one opens the Nether's folder as a normal world, 384 blocks high. | It opens as it was, whatever environment the plugin gives, so that one is still the Nether. | Nothing: new chunks would be another kind of world than those beside them. |
| `getWorldFolder()` and `getWorldContainer()` give folders whose files a plugin can read, write and delete. | It sees which files and folders are there and how large they are, and can delete a closed world or copy one to a new name as a whole, file by file as on Paper. The server does it with the folder itself, or with the last file copied. Half of it changes nothing, and the log says so. Reading and renaming the files fails, and so does putting others in ([D2976](../../docs/decisions/D2976.md)). An open world has its `region`, `entities`, `poi` and `data` folders before anything is saved in them. | Worlds' files in a plugin's own hands, where a stop in the middle leaves half a world. |
| `item-validation.resolve-selectors-in-books` in Paper's settings has the server fill in the selectors, scores and data in a book as it's opened. It's off by default. | It's off while a converted plugin runs: a book stays as it is, in the hand and on a lectern. Without one, or with `follow-paper=false`, they're filled in, as in the game. | A setting of its own for it, and somebody who wants it. |
| Each world has its own game rules, so `/gamerule` in one leaves the others alone. | All worlds share theirs, as in the game. | Game rules for each world in the server. |
| What a `BlockPopulator` sets past the edge of its chunk is kept by the game however much there is. | A world keeps it for 10,000 chunks that aren't made yet. At the limit it warns once in the log, and what goes in more of them is lost until some are made. | More room in the world's own data. |
| What a hopper puts into a composter is told of twice, with the same item and levels. | It's told of once. | Nothing: it only keeps a plugin from counting it twice. |
| Where a plugin unloads a world and its players are moved out before the call returns, every plugin gets their `PlayerTeleportEvent`. | Only the plugin that unloads the world gets it. | Asking the other plugins while one of them is in a call. |
| A `StructuresLocateEvent` for a plugin's own search reaches every plugin. | It reaches only the plugin that searches. | The same. |
| `setTicksPerAnimalSpawns(-1)` and those like it are read back as -1. | They're read back as what the world goes by then, 400 for animals and 1 for the rest. | Nothing: it's what the world does. |
| A trial spawner's `setCooldownLength` and its configurations' `setRequiredPlayerRange` are lost with `update`: the block has 36000 and 14 again. | The block keeps what the plugin set. | Nothing: it only makes the calls work. |
| The events of a plugin's own `setSize` and `setCenter` of a border, `setDifficulty`, `setSpawnLocation`, `setStorm` and `setThundering` come before the call returns. | They come once the plugin's own call from the server is over. | The same. |

## Entities

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `damage` called in the handler of an event about a hit is dealt inside that hit, so both hurt in full. | It's dealt once the hit is over, so the first hit's ten ticks hold against it, and only what's past that hit counts. A zombie that's hit for 6, with 3 more inside that, loses 5.9 health and not 8.9. | A hit inside a hit, with the entity lent out twice. |
| `damage`, `setHealth(0)` and `kill` that end an entity have its death told and its drops on the ground as they return. | It's dead with no health from then on, but its death is told and its drops fall once the plugin's call is over. All damage waits like that while another plugin, converted by itself, listens for it, since that one may refuse it. The health it leaves is there to read at once. | Calling other plugins while a call waits. |
| Every plugin hears of an entity while `spawn` runs, and one it's refused by isn't there as `spawn` returns. | Plugins converted together do. Any other hears of it once the call is over, and takes it away again if it refuses it. | The same. |
| `teleport` in the handler of an event about a hit moves a mob at once, so the hit pushes it from its new place. | It moves once the hit is over. It's pushed from its old place, and the move takes that speed away again. | Moving an entity in the middle of its own tick. |
| An `EntityDamageEvent` made with maps keeps the map of modifiers itself, and `setDamage` asks the functions what each takes of the new damage. | It has the numbers the map had then, and `setDamage` leaves the modifiers as they are, as functions that always give the same number do. | A place in the event for both maps, and a call into the plugin for each modifier. |
| Effects, equipment and passengers that a plugin changes in the handler of an event about a hit are there at once for every plugin. | They're there at once for the plugin itself, and for others once the hit is over. | The same. |
| A plugin that listens for `EntityDamageEvent` hears of a blow at an invisible armor stand, cancelled before anyone has a say. | It doesn't. | The server telling of a blow that never does anything. |
| `EntityCombustEvent` comes for boats, armor stands and small fireballs too. | It comes for mobs, players, items and orbs. | The server asking before it sets the others alight. |
| `spigot().respawn()` brings a player back before it returns, also in `PlayerDeathEvent`. | It does in a command, a task and the like. In the handler of an event it's once the event is over. | A respawn in the middle of a hit. |
| Every plugin hears of the respawn that `spigot().respawn()` brings before the call returns. | The plugin's own listeners do. The other plugins hear of it right after the call, in the same order, with the player alive by then. One that sets another place has the player moved there, without a `PlayerTeleportEvent`. | The server asking the other plugins in the middle of a call. |
| `Creeper.explode()` is over once the creeper has gone off, or has been kept from it. | The creeper goes off as it ticks next, so its events come after the plugin's call. | An explosion in the middle of a call, with every plugin asked. |
| The falling block of `EntityChangeBlockEvent` is the one `EntitySpawnEvent` has next, as sand begins to fall. | The two have different UUIDs, and nothing a plugin changes of the first stays. | The server making the falling block before it asks about the block. |
| `EntityRemoveEvent` comes in the moment an entity goes, so an end crystal has it before its `EntityExplodeEvent`. | It comes as the tick ends, after everything else the tick had, and after the plugin's call where the plugin removes it. | An event in the middle of every way an entity can go. |
| `Projectile.canHitEntity` is false for what the arrow has already pierced, and for a player in a world without PvP. | Neither is looked at, so it can be true there. The hit itself goes as in the game. | The server telling what an arrow has pierced. |
| A shield whose `blocks_attacks` lets part of a hit through keeps the player from flying: no `PlayerVelocityEvent`, and no second push for Knockback. | They fly, and Knockback pushes them once more, as in Minecraft without Paper. | Nothing: the server goes by Minecraft. Minecraft's own shield blocks all of a hit, and is the same on both. |
| The same shield within the time they can't be hurt again in full: the last hit is taken off before the shield halves what's left, so a second hit as strong as the first still hurts. | The shield halves it first, as in Minecraft without Paper, so the second does nothing. | Nothing: the server goes by Minecraft. |
| A player is sent all of their own attributes again after each change of world, and `max_health` too as they join and respawn. | They're sent only what changed, as in Minecraft without Paper. Their client has the rest already. A plugin that listens to packets sees fewer `update_attributes`. | Nothing: the server goes by Minecraft. |
| In `PlayerRespawnEvent` a player's own view and simulation distance read as the server's. | They read as the player's own, as before and after it. | Nothing: they're the same again in `PlayerPostRespawnEvent`. |
| `getTicksLived` of a player goes on counting over a respawn. | It starts again at 0, as in Minecraft without Paper. | Nothing: Minecraft times much by it. |
| `setHealth` on a dead player who hasn't respawned has `getHealth` give that number and leaves them stuck: they can't be hurt, and their respawn button does nothing until they rejoin. | They stay dead and can respawn, and `getHealth` goes on giving 0. Within `PlayerDeathEvent` it lets them live on, as on Paper. | Nothing: no plugin wants a player who's stuck. |
| What a player drops as they die is there before the message is in the chat, on their death screen and in the console, so the packets and each `ItemSpawnEvent` come first. | The message comes first, as in Minecraft without Paper. `PlayerDeathEvent` is before both. | Nothing: the server goes by Minecraft. |
| A listener that cancels `EntityPotionEffectEvent` for a player's effect that a command, milk, a totem or the server takes keeps the effect from going at all. | The event comes just after it went, and the effect is given back at once, so the player's client sees it go and come. | The server asking before it takes one. |
| `EntityPotionEffectEvent` comes for every effect that a mob gets or loses. | For mobs it comes for potions, clouds, arrows and what plugins do. Nobody hears of an effect of a mob that runs out, is cleared by a command or goes with its death. | The same event of the server for mobs. |
| `EntityPotionEffectEvent` comes for an effect that `/effect give` gives a player where a plugin runs the command itself, from a task or an event. | It doesn't, and nobody can refuse it. It comes for one that a player, the console or a command block gives. | Asking plugins while one of them is in the middle of a call. |
| A player brought back by `spigot().respawn()` within `PlayerDeathEvent` can't be hurt or killed until they join again. | They can be, as after any other respawn. | Nothing: it's a fault that no plugin wants, and it would help cheaters. |
| The respawn that `spigot().respawn()` asks for within `PlayerDeathEvent` is over when the call returns, so later listeners see the player alive. | It comes right after the event, in the same tick, with the same events in the same order. | The server ending a death in the middle of its event. |
| `sleep` and `wakeup` have `PlayerBedEnterEvent` and `PlayerBedLeaveEvent` told while they run, and one that refuses the first keeps the player up. | The player lies down or gets up all the same, and nobody hears of it. | The server asking the other plugins in the middle of a call. |
| `getLastPlayed`, `getFirstPlayed`, `getLastLogin` and `getLastSeen` of a player who isn't on the server are 0 where the file has no `bukkit` or `Paper` tag. | They're the time the file was last written. | Nothing: a plugin that removes who's been away for long would remove everybody a server had before it changed to Calcite. |
| `PrePlayerAttackEntityEvent` for an item frame, a painting or a leash knot comes once that's broken, so it isn't in the world any more. | It comes just before, and it's still there. It's cancelled from the start on both, and nothing a listener does to it changes anything. | The server telling plugins of the hit after what it did. |

## Libraries that plugins load

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| argon2-jvm needs the C library of Argon2 on the machine, or its own jar with that in it, and `System.loadLibrary("argon2")` fails without. A hash takes about 0.1 s, on a thread beside the server's. | Argon2 is always there, for argon2-jvm and for Bouncy Castle's `Argon2BytesGenerator`. A hash with 64 MiB and two passes holds the server up for about 0.6 s, in an asynchronous task too, and one that asks for more than 256 MiB is refused with a line in the log. argon2-jvm's `hashAdvanced`, and what else goes by the C library's own context, throws. | A function of the server's that hashes beside the tick. |
| CraftEngine downloads about 90 libraries as it runs, from a list in a file of its own, and makes classes with ASM and Byte Buddy. | The libraries aren't there and no class is made, so it doesn't enable. | Reading that file, and writing by hand in Calx what the classes it makes do. A converted plugin never makes code as it runs. |
| InteractiveChat's add-on for DiscordSRV asks its author's site which libraries to download. | They aren't there, so what needs them fails. The converter asks no such site. | A list in the plugin's jar, or the jars themselves given with `--libraries`. |
| A plugin with `libraries` in its `plugin.yml`, as DonateCase, has `Loading 4 libraries... please wait` in the log as it's loaded, and a `Loaded library` line for each. | The converter has put them in the bundle, so nothing is loaded and nothing is said of it. | Nothing: no library is downloaded as the server starts. |

## Databases

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A connection to MySQL is encrypted if the server offers it, unless the settings switch that off. | It's never encrypted. If the server offers it and the settings say nothing, a connection to the same machine goes on, one to a private address goes on with a warning in the log, and any other is refused unless the settings have `useSSL=false`. Settings that ask for encryption are refused with the name of the setting. | TLS as a client on a connection that's already open. Calx's `std.net.tls` only has it from a connection's start. |
| Every setting in the address of a MySQL database does what the driver's documentation says. | Those for accounts, timeouts, connecting again, several servers, time zones, session variables, batches, statements the server prepares and how values are read do that. The others do nothing. | Each of them written from the documentation, as the driver itself is under the GPL. |
| A plugin that asks for MariaDB's driver in its `libraries` gets that driver. | It gets Calcite's own, by the same names. It's the one for MySQL with this one's settings, words and types. A copy in the plugin's own jar is converted with the rest of it instead. | Nothing: MariaDB's is under the LGPL, which would say how the converted plugin can be passed on (D2990). |

## Threads

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A thread that was started has begun by the time its starter has done some milliseconds of work, and waits where it waits. | It hasn't begun until its starter waits or is done. If the starter closes what the thread is to wait for in the same call, the thread finds it closed. Only a `WatchService` without a folder waits for threads that were started a lot of work before, as WorldEdit's do. | Knowing how much time has passed in the middle of a call, which a plugin can't, since a recording has to replay the same (D2961). |
| `PipedInputStream` holds 1,024 bytes, or as many as its maker says, and whoever writes more waits until some are read. | It gets larger instead, so nobody waits to write. | Nothing planned: a plugin that writes and reads on one thread would stand still for good. |

## Files

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A plugin gets to every folder in `plugins/`, other plugins' too. | It gets to its own, and to those of the plugins in the same bundle. Any other it asks for is one it has for itself, kept in `.plugins` in its own folder and left out of that folder's list (D2925). What it puts right in the server's folder is in `.server` there, and `user.home` is `.server/home`. The log says once when the real one has something in it that the plugin looked for. | The server's owner allowing a plugin another one's folder. |
| A plugin that adds libraries to its own class loader can have others in a loader of their own, which find their own classes first. | All libraries it downloads are in one then. Where two of them have a class by the same name, both find the first one's. | Following which library each loader of the plugin gets, before it runs. |
| A plugin reads and writes the server's own files: `server.properties`, `bukkit.yml`, `spigot.yml`, `paper-global.yml` and `logs/latest.log`. Multiverse-Core copies them into what `/mv dumps` makes. | It finds none of them. | Nothing: `server.properties` has the passwords of RCON and of the management server, and Calcite has no `bukkit.yml`, `spigot.yml` or `paper-global.yml`. What a plugin may know of the settings it asks the server for, as `Bukkit.getMaxPlayers()` does. |
| `File.getUsableSpace` and the like tell of the disk of any path. | Of the plugin's own folders for a path in them, and of the disk those are on for any other, as the server's folder is nearly always on the same. | Letting a plugin look at a path outside its folders, which it can't. |
| `Files.getOwner` and `setOwner` tell and change who owns a file, and `createSymbolicLink` and `createLink` make links. | Each throws an `UnsupportedOperationException` that says so. | Nothing: a link could lead out of the plugin's folder, and who owns the server's files isn't a plugin's to decide. |
| A file has a time it was made and one it was last read. | Both are the time it was last changed. `setTimes` sets that one and leaves out the others, and `setAttribute` refuses them. | The server keeping the two, which not every disk does. |
| `Files.getFileAttributeView` gives a view of a file's owner and its POSIX permissions on Linux. | It gives null for each but the basic one, as Java does on a disk that hasn't got them. Plugins ask for that before they copy permissions from one file to another. | The same as for owners, above. |
| `AsynchronousFileChannel` calls its handlers on a thread of its own pool. | On one of the common pool's, unless the channel was opened with an executor. | A recording of what Java calls its threads. |

## Languages

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `Locale.getDisplayCountry(Locale)` and the like give names in about 200 languages. | In 23 of them, English among them. For another it's the English name, which is what Java gives where it has no translation. | The rest of CLDR's names, 8 KB a language in each plugin that asks for them. |
| `getDisplayCountry()` and the like without a locale give names in the default one, which a plugin can set. | They're always in English. | Taking the 23 languages along in each plugin that asks for an English name. |
| `Currency.getSymbol(Locale)` gives the sign a country writes for its own currency. | That's right for the 32 currencies most servers' countries have. For another it's the shortest sign English text has for it, such as `$` in Argentina and `£` in Egypt. | CLDR's currencies for every country, 2 KB in each plugin that writes an amount. |
| `Locale.getAvailableLocales()` gives 1158 locales. | It gives 1184: all but 18 of Java's, which are of languages few computers are set to, such as Moksha and Skolt Sami, and 44 it hasn't. | The rule Java leaves some of CLDR's locales out by. |
| `Currency.getDisplayName(Locale)` gives names in about 200 languages. | In 23 of them, English among them. For another it's the English name. | The rest of CLDR's names. |
| `Chronology` has five calendars: ISO's, the Hijrah one, the Japanese, the Minguo and the Thai Buddhist. | Only ISO's, which is the one all dates have unless a plugin asks for another. `Chronology.of("Japanese")` throws a `DateTimeException`, and the converter lists `getAvailableChronologies()` as missing. | The four calendars, with their dates and eras. |
| A `KeyStore` can hold a `SecretKey` and write it to a file. | `store` writes RSA keys and certificates. With another kind of key in it, it throws a `NoSuchMethodError` that says which. | The form Java's files have those in. |
| Keys can be agreed on and made with X25519 and X448, and made and signed with Ed25519, Ed448 and DSA. | They can with secp256r1, secp384r1, secp521r1 and RSA, and agreed on by Diffie-Hellman. For another it's a `NoSuchMethodError` that says which. An SSH client in a plugin goes on to one of the curves that are there: JSch's copies files to today's OpenSSH that way. | Each of them written from its RFC. |
| Diffie-Hellman's `KeyPairGenerator.initialize(int)` takes sizes from 512 bits up. | 2048, 3072, 4096, 6144 and 8192, with the primes of RFC 7919. Any prime from 512 bits up can be given with a `DHParameterSpec`. | A recording of which primes Java has for the others. |

## Random numbers

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `nextGaussian(mean, stddev)` and `nextExponential()` of a generator with a seed come from McFarland's tables, and so does `nextGaussian()` of a `SplittableRandom` or of a plugin's own `RandomGenerator`. | They're spread the same, but the numbers are others. `Random.nextGaussian()` gives Java's own. | Those tables, 8 KB in each plugin that asks. |
| `RandomGeneratorFactory` makes a generator from a `long` or from a `byte[]`, and says which can jump ahead. | From a `long` it only makes a `Random` and a `SplittableRandom`, and throws an `UnsupportedOperationException` that says so for the others. `create(byte[])`, `isJumpable` and `isLeapable` aren't there, so the converter lists them. | How Java makes a seed into a state, which only its source says, and the jumps, which are published. |

## Pictures

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `new Font("Arial", …)` is a font of the machine's, if it has one by that name, and `getAvailableFontFamilyNames` lists them. | It's Aileron, a small font every plugin that draws text has with it: ASCII and a few marks. The list has Java's five own names and what the plugin has registered. A font a plugin brings itself, by `Font.createFont`, is drawn as it is. | Reading the machine's fonts, which a plugin has no way to. A plugin that wants its own font brings its file along. |
| `MinecraftFont` writes on maps with Minecraft's own letters. | It has letters drawn for Calcite, as wide as Minecraft's, so a text takes the same room and looks a little different. | Nothing: Minecraft's are Mojang's, so they aren't here (D30). |
| Bold and italic text of a font without a file for them is thickened and slanted. | It's drawn as the plain one. | Doing the same to the outlines, by a recording of how much. |
| Small text is fitted to the pixels where the font says how. | Letters are drawn by their outlines, smooth if `RenderingHints` ask for it. | An interpreter for the programs in TrueType fonts. |
| Which pixels a shape covers, and how dark a smooth edge is, are Java's own. | The same for nearly all of what two recordings have: filled ovals, rectangles and smooth polygons everywhere, also between the pixels, straight lines, and the colors of a `GradientPaint` but for 1 of 255 here and there. A few pixels differ at the tip of an arc, along an oval's or a round corner's outline, with a pen nearly as wide as the curve is tight, in what's turned, and at the edge of a clip that's no rectangle. With `VALUE_STROKE_PURE` and no smoothing more do. | Java's sums, step by step, where they round. |
| The metadata of `ImageIO` is there. | It isn't, so the converter lists it. | Writing it. |
| `ImageIO` reads and writes PNG, JPEG, GIF, BMP and WBMP. | It reads and writes PNG, and says so of any other. | Readers for them that run in WebAssembly, which Calx's `std.image` doesn't have yet. |

## Requests to the web

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `HttpClient.Builder` takes a proxy, an `Authenticator`, a `CookieHandler`, an `SSLContext`, `SSLParameters` and an address of its own to send from. | Each throws an `UnsupportedOperationException` that says what isn't done yet, and what works instead. `ProxySelector.getDefault()`, `NO_PROXY` and an `SSLContext` that trusts the system's list are taken, as they ask for what a client does anyway. | The server's own client taking them, which sends every plugin's requests. |
| `BodyPublishers.ofFile` and `ofInputStream` are read as the request is sent. | They're read as the publisher is made. | A request that waits for its body as well as for its answer. |
| A plugin's own `BodySubscriber` is handed an answer as it comes, and only as much as it asks for. A `BodyPublisher` of its own is asked for more as the request goes out. | The subscriber is handed the answer once all of it is there, in pieces of 16 KiB one after the other until it cancels. The publisher is asked for everything before the request goes out. | The server's own client handing bodies over in pieces. |
| A plugin's own `URLStreamHandler` decides everything about its addresses. | It's asked to open one, to read one, to write one out and for its usual port. Two of its addresses are the same if Java's own handler says so. | The rest of its methods asked as well, which no plugin that was looked at has. |

## XML

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `XMLStreamReader` reads a stream as the plugin goes on. | It reads all of it as it's made, so one that's still coming is waited for to its end. What's wrong with the document is still thrown where it comes. | A reader that stops in the middle of a stream. |
| An `EntityResolver` or an `XMLResolver` is asked for what's outside a document. | Neither is, and nothing outside a document is ever read. | Nothing, it's meant: that's how a document sent by somebody else reads files on a server. |

## Connections under TLS

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A plugin's own `TrustManager` takes the place of Java's check, so one that accepts everything reaches a server whose certificate nobody has signed. | The certificate is always checked: by whom it's signed, for which name and for which dates. A `TrustManager` of the plugin's own is asked after that and can only refuse more. With one that accepts everything, such a server gives an `SSLHandshakeException` that says why. | Nothing, it's meant: with no check, anybody on the way can read and change what's sent. To trust a certificate of its own, a plugin gives it to `TrustManagerFactory.init` in a `KeyStore`. |
| An `SSLSocket` checks the server's name only if its `SSLParameters` say so. | It always does. | The same. |
| Which TLS version and cipher are used follows what a plugin enables. | The server's own TLS picks the best both sides have, 1.2 at the least. No application protocol is offered, and no certificate of the client's is sent. | Handing those choices to the system's TLS. |
| A connection that's in use can be encrypted from then on, as mail and databases do with `STARTTLS`. | That's refused, and the connection is closed. Where nothing has been sent or has come yet, as in most HTTP clients, a new one under TLS takes its place. | Handing an open connection to the system's TLS, which Calx's `std.net.tls` can't do yet. |
| `HttpsURLConnection` takes any `SSLSocketFactory`. | One whose context trusts the system's list, with a `TrustManager` of the plugin's own if it wants, which costs a second connection to each host. A `KeyStore` of the plugin's own, or a factory of its own class, gives an `SSLException`. A socket of the same context works. | Sending requests over such a socket. |
| `getCipherSuite()` and `getProtocol()` say what was agreed. | The same, but on a server under macOS, or with a libcurl that isn't built with OpenSSL, they say `TLS_AES_128_GCM_SHA256` and `TLSv1.3` whatever was agreed. | A system that says so. |

## Ports that plugins open

`docs/decisions/D2950.md` says why these are as they are.

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A plugin listens on any port the system gives it. | So it does from port 1024 up, unless `listen` in `plugins/capabilities.toml` says which ones it may. A port below 1024 always has to be in that list. One it may not have throws a `BindException`, "Permission denied", and the server's log says what to write to allow it. | Nothing, it's meant. |
| A plugin can open as many ports and connections as the system allows. | Four ports, and 128 open connections that came to them. More wait until one closes. | Higher limits in the server. |
| What a client sends waits in the system until the plugin reads it. | It comes to the plugin at once. A connection that has sent 16 MiB the plugin hasn't read is closed, with a line in the log. | Pausing a single connection, which Calx's `std.net` can't do yet. |
| A thread that waits for a connection, a request or more of its body goes on at once. | It goes on in the next tick, so an answer takes up to 50 ms longer. | Threads that go on between two ticks. |
| A write waits until a slow client has taken most of what came before. | The same in a thread that writes straight to the socket or the response's stream, or copies a file or a stream to it. Through a `BufferedOutputStream` or another wrapper it doesn't wait, and the rest is kept in the plugin's memory. | Wrappers whose writes can wait. |
| A client that has closed its half of a connection still gets its answer. | It doesn't: the connection counts as closed. Browsers, game clients and `curl` don't do that. | A half-closed connection in Calx's `std.net`. |
| `ServerSocket` throws as soon as a port is taken. | The same, but while a plugin is reloaded or after a hot restart the server only opens the port once the new version has taken over. Then the first `accept` throws, and an `HttpServer` says so in the log. | Knowing sooner whether the port will be free. |
| `HttpsServer` serves HTTPS. | `HttpsServer.create` throws an `IOException` that says so. A plain `HttpServer` works, and a proxy in front of it can have the certificate. | A plugin's certificate handed to the server, whose TLS then has it. |
| `supportedOptions()` of a channel has 14 options on Linux, among them how often the system asks whether the other side is still there. | It has eight, and three for a `ServerSocketChannel`. | The rest, which the server would have to set. |

## Arguments of commands

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| The message of `ArgumentTypes.signedMessage()` has the signature of the player's client, where it signs them. This is from Paper's documentation, not recorded. | It's always a message without one, as Paper gives for the console. The client is shown a text up to the end of the line. | The argument shown to the client as Minecraft's `message`, so it signs it, and the signature handed on to the plugin. |
| The server stops when a plugin's `requires` throws as the commands are sent or as the console types one. A player's client gets no commands, and a line with that word is answered with nothing. | The exception is logged, once for each `requires` until the next reload, and it counts as false: the client gets the commands without that word, and typing it says so, as for any word that isn't known. | Nothing: no plugin can rely on a server that stops. |
| The nodes of `AsyncPlayerSendCommandsEvent` are the whole of every command the player is shown. | Those of the plugin's own Brigadier commands are. Any other has its name and the one argument a plain command has, as the server only tells their names. What a listener puts there, changes or takes away is shown all the same, and what it adds to one of those comes beside what the command has. | The server telling a plugin the trees of vanilla's and other plugins' commands each time they're sent. |

## Data packs

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| There's a pack called `paper` that's always on, and `getPacks()` has it. | The server has no such pack, so `getPack("paper")` is null. | Nothing: what's in it is Paper's own. |
| `RegistryEvents` has an event for each registry a plugin can add to. | Enchantments and damage types are there. For another registry the report names the event, and a handler for it is never called, which the log says. | A builder in the library for each registry (`runtime/jrt/registry_entries.calx`), once a plugin needs one. |
| What a bootstrapper adds is only in the server's memory. | It's a data pack that the server makes anew at each start, `plugin/<name>/made`, so `/datapack list` shows it, and `/datapack disable` switches it off for the next start, the plugin's enchantments with it. | Nothing planned: this way clients, tags and `/reload` treat it as any other pack. |
| `LifecycleEvents.TAGS` comes again at each `/reload`, with the cause `RELOAD`. | It comes once, as the server starts. What was added stays through a `/reload`. A pack that changes a tag after the start isn't seen by the handler until the next one. | Making the pack again as the server reads its packs again. |
| `LifecycleEvents.DATAPACK_DISCOVERY` lets a bootstrapper add a pack from its jar or from a folder. | The report names it, and its handler is never called, which the log says. | Putting the files of such a pack in the one the plugin makes. |

## Texts

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| The numbers in the payload of a custom click keep their kinds, so `5b` is still a byte when the click comes back. | They do in a dialog that's shown with `showDialog`. In a text a byte becomes true or false, and any other whole number an int if it fits one. | The library keeping its texts as NBT and not as JSON. |
| A text of a class the plugin has put under BungeeCord's `BaseComponent` goes through the chat library's `Gson`. Without an adapter there it's the JSON of its fields, which isn't a text. | One with a `write(JsonWriter)` of its own, as Adventure's has, is asked that way, whether there's an adapter or not. Without either, what its `toLegacyText()` gives is sent, without clicks and hover texts, and the log says once which class it is. The others are sent whole. | Nothing: more of the plugin's texts arrive this way. |
| A text that several players see at once, such as a join message, is in the language of each, with the words a plugin gave `GlobalTranslator`. | It's in the one they all have. If they have different ones it's in English. | The server making such a text anew for each player. |
| The names of entities, the texts of text displays and the server's own scoreboard are also shown with a plugin's translations. | They're shown with the keys, or with their fallback. A plugin's own scoreboard is translated. | The server making them anew for each player. Putting the words into the world itself would lose the keys. |
| A click's callback that throws a `java.lang.Error` stops the server. | The player is kicked, as for any other exception. | Nothing: nobody is helped by a server that stops. |
| A line of chat that a plugin has decorated still counts as signed by its player, with the new words beside the old. | It's sent as a message from the server, so a client doesn't show who signed it. | The server taking new words beside those that were signed. |

## Minecraft's own classes

What plugins call past Bukkit, in `net.minecraft` and `org.bukkit.craftbukkit`. What isn't there says so with the method's name when it's called, and the rest of the plugin goes on.

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A block that a plugin sets in steps, as WorldEdit does, has its neighbors and their shapes changed in the middle of the plugin's call, by the step that asks for it. | They change once the call is over, all with the block's last state. A block that the plugin reads later in the same call is still as it was before its neighbors heard. | Letting the server do redstone and the like in the middle of a call of a plugin. |
| `Block.updateFromNeighbourShapes` works out which shape a block would take before it's set. WorldEdit calls it if somebody switches its side effect `validation` on, which is off at first. | It throws. | A function of the server that shapes a block without setting it. |
| Blocks written into the `LevelChunkSection` of a loaded chunk have no light and no height maps until the plugin updates both, and `read`, `write` and `maybeHas` work on one. | They have both at once, and clients see them once the chunk is sent again, as on Paper. Those three methods throw. | Nothing planned. |
| An item can be used on a block with no player there, as by WorldEdit's `//brush apply` with an item. | It throws. | A function of the server that uses an item for a plugin. |
| A chunk can be made again beside the world, up to the step that's asked for, as for WorldEdit's `//regen`. Any seed, generator and biome provider will do. | It comes finished, so a tree that reaches in from the chunk beside it is whole. Another seed than the world's throws, and so does a world whose terrain a plugin makes. | A step to stop at, a seed and the plugin's own generator, for a world that's opened like another. |
| The loop of a level's chunk source can wait for its chunks as long as they take. | The server waits at most 15 seconds a tick for the chunks of plugins. Past that the chunks that aren't there count as failed, as they may in WorldEdit's `//regen` of a very large selection, which then stops. | Nothing planned: the players would be thrown out. |
| A plugin that opens worlds with Minecraft's own classes, as Worlds does, can make one hardcore or with a bonus chest, have an old world's chunks brought up to date before it's opened, and move the world folders of a server from before 26.1. | A world is made without the first two, and the log says so. Bringing chunks up to date throws, as they are as they're loaded, and so does moving a folder. | A world's own hardcore and bonus chest. |
| A plugin can keep saved data of its own in a level's `SavedDataStorage`. | Only the world's persistent data is there. Any other kind throws. | A place for it in the world's folder. |
| `World.save(true)` waits for that world's files. | It waits for those of all worlds. | Nothing planned: the files are complete either way. |
| `CraftServer.worlds` by reflection is the server's own map of worlds, so what a plugin puts in or takes out counts. | It's a copy. A level that a plugin made leaves it as its chunk source is closed. | Nothing planned. |
| A feature or a structure that a plugin places into a level of its own reads that level as it goes, so what the plugin put there before counts, as with WorldEdit's `//feature` and `//structure` after other edits in the same command. | It reads the world as it is. All that it comes to goes into the plugin's level after that. | A generator that asks a plugin for each block. |
| The plugin gives the random numbers for a feature, a structure takes any seed, and it asks the plugin about the biome where it starts. | The numbers are the server's own. Another seed than the world's throws. The plugin is asked about one biome, the one at Y 64 in the middle of the first chunk. | The numbers and the seed as part of the server's function. |
| `DedicatedServer.options` has what the server was started with. | It's null. | Nothing planned: Calcite's own options have other names. |
| `MinecraftServer.getCommands()` has the tree of every command: the game's, Bukkit's and each plugin's. | It has only this plugin's own that are made with Brigadier. Taking one of those out of the tree, or putting one in, does the same as on Paper. A command of the game's or of another plugin's isn't in it, so taking that out does nothing, and one put in under such a name takes its place. | The server telling plugins its tree of commands and taking changes to it. |
| CommandAPI's `NATIVE` executors get a sender that gives a command for somebody else, a `ProxiedNativeCommandSender`. | Making one throws, so such a command doesn't run. Its other executors do. | A sender in the library that hands what it's told on to another. |
| A menu that a plugin runs itself with packets, as the library InvUI does, holds back what the server sends of the player's own inventory. | Those packets go out all the same. In a window with a lower half of its own, an item that comes to the player shows there until the plugin sends that slot again. | Letting plugins hold back `container_set_slot` and `container_set_content`, which the server counts on having arrived (CAL-2072). |
| In such a menu, scrolling over a bundle picks the item that comes out of it next. | The first one always does. | An item in the library that keeps which one is picked. |
| An entity a plugin makes with `new` keeps the number it was made with when it's put into a world. | It has a number of its own from 1,500,000,000 on for as long as it's only the plugin's, which is what its packets say. Put into a world, it gets another one from the server, and `getId()` says that one from then on. | Letting a plugin name the number of an entity it brings into a world. |
| A plugin can say from how far an entity is seen, by the tracker the server keeps of it. | Each is seen as far as its type is. MagmaGuy's models say in the log that they can't, and are shown to that distance. | A word of the server's for how far an entity is seen, and the tracker's own members in the library, which plugins look for by their types. |
| A plugin's class can extend one of Minecraft's own goals, such as `PanicGoal`. | The server runs Minecraft's own goals, so the plugin runs only a class that extends `Goal` itself, `NearestAttackableTargetGoal` or `AvoidEntityGoal`. Adding one of the others fails with an `UnsupportedOperationException` that says so. | Each of the other goals written for the converter's library too. |
| `MobGoals` lists the goals that other plugins gave a mob, and can remove them. | It lists Minecraft's own and those the plugin gave itself, and removes only those. | The server knowing the keys of the goals plugins give. |
| A mob with an `AvoidEntityGoal` flees to the best of ten places it draws, as its kind likes them. | With one that a plugin makes, it flees to the first of the ten that it can stand at. | The server's own choice of a place, asked for by a plugin. |
| Every component of an item has its value in Minecraft's own class, such as `FoodProperties`. | Numbers, texts, names, yes or no, rarity, colours, lore, enchantments, potions, custom data, bundles, model data, the tooltip's display, where it's worn and whose head it is have theirs. Asking for another's throws and names the component. Bukkit and Paper's data components have them all. | A class in the library for each. |
| A packet has the hashes of items' components, which a plugin can make and compare with `HashedStack`. | It throws. | Working out Minecraft's hash of a component in the library. |
| Loot tables can be rolled with Minecraft's `LootParams`. | It throws. Bukkit's loot tables work. | Minecraft's own classes for them in the library, on top of Bukkit's. |
| `AttributeSupplier.getBaseValue` says what an entity's type has for an attribute. | It throws. | A table of each type's attributes from the server. |
| `yRotO`, `xRotO`, `yBodyRotO` and `yHeadRotO` say how any entity was turned a tick ago, and `xo`, `yo` and `zo` where a player was. | They do for one of a class of the plugin's own. Of any other they say how it's turned now, and of a player where they are now. | The server keeping both for plugins. |
| A display, an interaction or an armor stand that a plugin makes with `new` and has shown in packets keeps its number when it's put into a world. | The server gives it another number then. | Putting an entity into a world under a number a plugin took. |

## Connections and their packets

A plugin's handlers in the pipeline of a connection, as PacketEvents and ProtocolLib put them there.

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A handler gets the packets of the login as they come and go, and what it changes in one or holds back takes effect. | It gets them together once the login is over, just before the first packet of the configuration, made from what came of the login: the client's name and UUID, the encryption, the compression, the profile and the client's answer to it. The same goes for the packets that take a client on to the configuration, to the game and back. What a handler changes in one of those or holds back isn't done, and the log says so once for each plugin and kind of packet. | Letting plugins hold up a login. |
| What a handler shows a player, such as a message, a sound, a boss bar or a block that isn't there, goes out at once, through the plugin's own handlers, and in its place among the packets the plugin sends. | A message, a line over the hotbar and a title for the player whose packet it is go out at once and in their place, but the plugin's own handlers don't see them. The rest, and all that's for other players, comes in the order it was asked for by the next tick, after the packets the handler sent. Beyond 4,096 of them or 4 MiB the rest is left out until then, and the log says so once. | Letting a call about a packet do all of that, and having the plugin see what it sends itself. |
| The packets of the encryption have the server's key, its verify token and the client's shared secret. | The server's ID, its key, the token and the salt are empty or 0, and the client's secret and its proof are zeros. The plugin sees that the connection is encrypted and whether the account is checked. The session's ID in the profile's packet is one of the plugin's own, the same for everybody. | Nothing: no plugin should have those. |
| The login's first packet has the name and the UUID the client sent. | It has those the login ended with. | The server telling plugins what the client sent. |
| A plugin can change the host and the address that a proxy put into the handshake, with `setServerHostname` and `setSocketAddressHostname` of `PlayerHandshakeEvent`. | Those two aren't there, and the converter says so for a plugin that calls them. The UUID, the properties and the message for a refused player work. | Letting a plugin decide a connection's address, which the server's own forwarding does now. |
| A plugin on a server in offline mode can check a paid account itself, by sending the client a request for encryption in the login. | It can't, so a plugin that signs players in goes by passwords only. | A way for a plugin to have the server check an account as the login starts, by the client's name. The event `login_profile` comes after that would be decided. |
| A plugin can send a packet to a client at any time from the handshake on, and answers the request of a login plugin of its own. | Before somebody is in the game a packet only goes out while one of the plugin's handlers has a packet of theirs, after the login. Any other is left out, and the log says so. | Taking packets for connections in the configuration from anywhere, and requests of plugins in the login. |
| The channel of a player who leaves is closed by the time of `PlayerQuitEvent`. | It's closed at the end of that tick. | Telling the plugin of the closed connection before the event. |
| `Channel.localAddress()` is the server's address the client came in at. | It's the address in `server-ip`, or `127.0.0.1` where that's empty. | The server telling plugins the address of its end of each connection. |
| Reflection gives every public field of Paper's and Java's classes. | It gives 20,453 of the 20,533, and only their public ones. `getDeclaredFields` leaves out the private ones, and the ones left out of both are rare: `Material.data` and `LEGACY_PREFIX`, the names of the registries in `Tag`, the numbers in `java.awt.geom`'s shapes, and the inner workings of a few of Paper's classes. | A function for each in `runtime/jrt`. |
| Reflection finds the fields of every packet's class, which is how ProtocolLib reads and changes a packet. | It finds those of the packets that plugins with ProtocolLib take apart (`runtime/jrt/packet_fields.calx`), and asking for another's throws. Of those, one can be read and changed if all it has are numbers, texts and UUIDs. One with an item, a message, an entity's data or another of Minecraft's objects in it throws. | The order of the fields of more packets, and objects of the library's for what's in them. |

## Classes made as a plugin runs

Byte Buddy's calls are in the library (D2935), so ProtocolLib can make the few classes it needs that way. What isn't there says so with its name.

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| Byte Buddy can extend any class there is. | It can extend and implement those that the converter finds in the plugin's code, as it follows what's given to `subclass` and `implement`. For another, `load` throws and names the class. | Every call in a plugin asking whether its object is of a made class, which costs all of them. |
| Of several methods that a call could go to, `MethodDelegation` picks one by their parameters. | The object or class has to have one that takes part, or it throws when the method is called. | Byte Buddy's rules for which one is closer, held against recordings of it. |
| `getBytes` and `saveIn` give the class file, `redefine` and `rebase` change a class, and ASM writes one by hand. | They aren't there. | An interpreter for Java's bytecode in the plugin, which isn't planned. |

## Numbers

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `Math.sin`, `cos`, `tan`, `log` and `pow` come from Java, which works them out in another way on each kind of processor. | They can differ from those in the last digit. `StrictMath` gives the same as Java's. | Nothing: Java itself doesn't give the same everywhere. |

## Statistics for plugins' authors

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A plugin with bStats or FastStats sends its author what server it's on, once it has written `plugins/bStats/config.yml` or `plugins/faststats/config.properties`, and FastStats says so in the log at the first start. | Both read that they're off, so nothing is sent, no file is written and nothing is logged. | Nothing, it's meant: they'd report a version of Java, a system and a number of cores that the library makes up, and count a Paper server that isn't there. |
| A plugin's class that extends one of Minecraft's mobs is that mob: whatever method it has of its own takes the place of the game's. | Of an entity in the world the plugin is asked for those plugins were seen to have: how it ticks, travels, moves, is hurt, is clicked, gets on another, sounds and steps up, its goals, and whether it's saved, pushed, taken by a portal or gone when nobody is near. The converter names each other method that Minecraft would ask it for, such as `getName` or `jumpFromGround`, with its class. | More of these methods asked for. |
| A plugin's own mob is asked at the very moment, in the middle of what the game does with it. | The game's tick runs apart from the plugin's, so what comes after `super.tick()` finds the entity as it was before, and what comes after `super.actuallyHurt(...)` finds its health as it was. Its `move` is asked before the game moves it on its own, with how fast it goes, and not where a piston or water moves it. How it sounds when it's hurt or dies, and how high it steps, are asked once a second. Whether it's saved, pushed, stays or takes portals is asked at its first tick and every ten seconds, and until its first tick it isn't saved. | A tick of the server's that a plugin can start. |
