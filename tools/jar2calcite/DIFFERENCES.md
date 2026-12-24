# Known differences from Paper

What a converted plugin gets that a running Paper 26.4.1 was recorded to do otherwise, and what the same would take.

## Items and their metas in a configuration

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A fault in the SNBT under `PublicBukkitValues` is logged with the words and the position of Mojang's parser. | The same exception is logged and the meta is null as there, but the class, the words and the position of its cause are those of Calx's `std.nbt`. | An SNBT parser of the library's own that finds its faults where Mojang's does, in every plugin that reads items from a configuration. |
| `1e400` under `PublicBukkitValues` is read as the text `1`. | It's a fault, since it's too big for a double, and the meta is null. | The same parser. |
| An `internal` with the data of another block entity than the item's block logs an `IllegalStateException` that starts with "Invalid block entity". | The item is the same, and nothing is logged. | The text of the block and of the class of its block entity, for one line on the console. |
| The components a meta says an item hasn't any more are after the others, in an order that isn't the one they were taken away in. | They're after the others too, in the order they were taken away in. | A recording of more than one start, to find what decides it. It could be a number the JVM gives each object, which nothing can repeat. |
| In an item's bytes, the keys of a `block_entity_data` with one more key than its `id` have the `id` last. | The `id` is first there. The NBT is the same. | The steps Minecraft takes between the compound it keeps and the one it writes. |

## The server itself

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `Runtime.halt` ends the server at once, and nothing since the last save is kept. | The server saves and stops, as `System.exit` and `Bukkit.shutdown()` have it do. | Nothing: nobody is helped by a world that isn't saved. |
| A help topic factory that throws keeps the server from starting: the exception ends it with a crash report. | It's logged with the plugin's name, and the command goes without a topic. | Nothing: nobody is helped by a server that doesn't start. |
| A factory for `Command`, `BukkitCommand` or `CommandExecutor` is asked for the server's own commands too. | It's asked for plugins' commands only. The server's own have topics as Paper makes them. | A `Command` object for each of the server's own commands. |
| With no command running, as in a handler of a click or a scheduled task, `dispatchCommand` and `performCommand` run a command before they return. | They do too, but not always. If a plugin listens to something the command sets off, such as `PlayerTeleportEvent` for `/tp`, or intercepts packets, or the command belongs to a plugin outside the bundle, it runs once the plugin's call is over. So it does in the handlers of damage, healing, effects and experience, and as a player leaves. The answer is the same, and the log says at debug level which command waited and why, once for each. | Letting the server call plugins while a call waits, the calling one too (D2905). |
| Events about an advancement or a recipe a plugin gives or takes come while the plugin's call runs. This is assumed, not recorded yet. | The change is made once the call is over, so `PlayerAdvancementDoneEvent`, `PlayerRecipeDiscoverEvent` and the like come after it. What the call answers is the same. | Letting the server ask plugins in the middle of a call of one of them. |

## Databases

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A connection to MySQL is encrypted if the server offers it, unless the settings switch that off. | It's never encrypted. If the server offers it and the settings say nothing, a connection to the same machine goes on, one to a private address goes on with a warning in the log, and any other is refused unless the settings have `useSSL=false`. Settings that ask for encryption are refused with the name of the setting. | TLS as a client on a connection that's already open. Calx's `std.net` only has the server's side of that. |
| Every setting in the address of a MySQL database does what the driver's documentation says. | Those for accounts, timeouts, connecting again, several servers, time zones, session variables, batches, statements the server prepares and how values are read do that. The others do nothing. | Each of them written from the documentation, as the driver itself is under the GPL. |
| A plugin that asks for MariaDB's driver in its `libraries` gets that driver. | It gets Calcite's own, by the same names. It's the one for MySQL with this one's settings, words and types. A copy in the plugin's own jar is converted with the rest of it instead. | Nothing: MariaDB's is under the LGPL, so it can't be in a converted plugin that somebody passes on. |

## Files

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `File.getUsableSpace` and the like tell of the disk of any path. | Of the plugin's own folders for a path in them, and of the disk those are on for any other, as the server's folder is nearly always on the same. | Letting a plugin look at a path outside its folders, which it can't. |
| `Files.getOwner` and `setOwner` tell and change who owns a file, and `createSymbolicLink` and `createLink` make links. | Each throws an `UnsupportedOperationException` that says so. | Nothing: a link could lead out of the plugin's folder, and who owns the server's files isn't a plugin's to decide. |
| A file has a time it was made and one it was last read. | Both are the time it was last changed. `setTimes` sets that one and leaves out the others, and `setAttribute` refuses them. | The server keeping the two, which not every disk does. |

## Languages

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `Locale.getDisplayCountry(Locale)` and the like give names in about 200 languages. | In 23 of them, English among them. For another it's the English name, which is what Java gives where it has no translation. | The rest of CLDR's names, 8 KB a language in each plugin that asks for them. |
| `getDisplayCountry()` and the like without a locale give names in the default one, which a plugin can set. | They're always in English. | Taking the 23 languages along in each plugin that asks for an English name. |
| `Currency.getSymbol(Locale)` gives the sign a country writes for its own currency. | That's right for the 32 currencies most servers' countries have. For another it's the shortest sign English text has for it, such as `$` in Argentina and `£` in Egypt. | CLDR's currencies for every country, 2 KB in each plugin that writes an amount. |
| `Locale.getAvailableLocales()` gives 1158 locales. | It isn't there, so the converter lists it. | CLDR's list of those it has much of, which its files for programs don't have. |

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
| Which pixels an oval, a curve or a wide line covers, how dark a smooth edge is and how two see-through colors round are Java's own. | They're worked out from what Java's documentation says and haven't been held against its pixels, so one at an edge can be another, or a shade off. | A recording of Java's pixels for each. |
| `ImageIO` reads and writes PNG, JPEG, GIF, BMP and WBMP. | It reads and writes PNG, and says so of any other. | Readers for them that run in WebAssembly, which Calx's `std.image` doesn't have yet. |

## Requests to the web

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `HttpClient.Builder` takes a proxy, an `Authenticator`, a `CookieHandler`, an `SSLContext`, `SSLParameters` and an address of its own to send from. | Each throws an `UnsupportedOperationException` that says what isn't done yet, and what works instead. `ProxySelector.getDefault()`, `NO_PROXY` and `SSLContext.getDefault()` are taken, as they ask for what a client does anyway. | The server's own client taking them, which sends every plugin's requests. |
| `BodyPublishers.ofFile` and `ofInputStream` are read as the request is sent. | They're read as the publisher is made. | A request that waits for its body as well as for its answer. |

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
| The attributes of an `HttpExchange`, the exact texts of an `HttpServer`'s refusals and the order of its headers are Java's own. | They're as its documentation says, or as clients see them. Where that says nothing they haven't been held against Java. | A recording of Java's answers. |

## Arguments of commands

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| The message of `ArgumentTypes.signedMessage()` has the signature of the player's client, where it signs them. This is from Paper's documentation, not recorded. | It's always a message without one, as Paper gives for the console. The client is shown a text up to the end of the line. | The argument shown to the client as Minecraft's `message`, so it signs it, and the signature handed on to the plugin. |
| The server stops when a plugin's `requires` throws as the commands are sent or as the console types one. A player's client gets no commands, and a line with that word is answered with nothing. | The exception is logged, once for each `requires` until the next reload, and it counts as false: the client gets the commands without that word, and typing it says so, as for any word that isn't known. | Nothing: no plugin can rely on a server that stops. |

## Data packs

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| There's a pack called `paper` that's always on, and `getPacks()` has it. | The server has no such pack, so `getPack("paper")` is null. | Nothing: what's in it is Paper's own. |

## Texts

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| The numbers in the payload of a custom click keep their kinds, so `5b` is still a byte when the click comes back. | They do in a dialog that's shown with `showDialog`. In a text a byte becomes true or false, and any other whole number an int if it fits one. | The library keeping its texts as NBT and not as JSON. |

## Minecraft's own classes

What plugins call past Bukkit, in `net.minecraft` and `org.bukkit.craftbukkit`. What isn't there says so with the method's name when it's called, and the rest of the plugin goes on.

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A block that a plugin sets in steps, as WorldEdit does, has its neighbors and their shapes changed in the middle of the plugin's call, by the step that asks for it. | They change once the call is over, all with the block's last state. A block that the plugin reads later in the same call is still as it was before its neighbors heard. | Letting the server do redstone and the like in the middle of a call of a plugin. |
| `Block.updateFromNeighbourShapes` works out which shape a block would take before it's set. WorldEdit calls it if somebody switches its side effect `validation` on, which is off at first. | It throws. | A function of the server that shapes a block without setting it. |
| A `LevelChunkSection` of a loaded chunk can be written to, past light, clients and neighbors. | It can be read, and writing throws. Setting through the chunk or the level works. | Nothing planned: the players wouldn't see it on Paper either until they come back. |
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
| A mob with an `AvoidEntityGoal` flees to the best of ten places it draws, as its kind likes them. | With one that a plugin makes, it flees to the first of the ten that it can stand at. | The server's own choice of a place, asked for by a plugin. |
| Every component of an item has its value in Minecraft's own class, such as `FoodProperties`. | Numbers, texts, names, yes or no, rarity, colours, lore, enchantments, potions, custom data, bundles, model data, the tooltip's display, where it's worn and whose head it is have theirs. Asking for another's throws and names the component. Bukkit and Paper's data components have them all. | A class in the library for each. |
| A packet has the hashes of items' components, which a plugin can make and compare with `HashedStack`. | It throws. | Working out Minecraft's hash of a component in the library. |
| Loot tables can be rolled with Minecraft's `LootParams`. | It throws. Bukkit's loot tables work. | Minecraft's own classes for them in the library, on top of Bukkit's. |
| `AttributeSupplier.getBaseValue` says what an entity's type has for an attribute. | It throws. | A table of each type's attributes from the server. |

## Connections and their packets

A plugin's handlers in the pipeline of a connection, as PacketEvents and ProtocolLib put them there.

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A handler gets the packets of the login as they come and go, and what it changes in one or holds back takes effect. | It gets them together once the login is over, just before the first packet of the configuration, made from what came of the login: the client's name and UUID, the encryption, the compression, the profile and the client's answer to it. The same goes for the packets that take a client on to the configuration, to the game and back. What a handler changes in one of those or holds back isn't done, and the log says so once for each plugin and kind of packet. | Letting plugins hold up a login. |
| The packets of the encryption have the server's key, its verify token and the client's shared secret. | The server's ID, its key, the token and the salt are empty or 0, and the client's secret and its proof are zeros. The plugin sees that the connection is encrypted and whether the account is checked. The session's ID in the profile's packet is one of the plugin's own, the same for everybody. | Nothing: no plugin should have those. |
| The login's first packet has the name and the UUID the client sent. | It has those the login ended with. | The server telling plugins what the client sent. |
| A plugin on a server in offline mode can check a paid account itself, by sending the client a request for encryption in the login. | It can't, so a plugin that signs players in goes by passwords only. | A way for a plugin to have the server check an account as the login starts, by the client's name. The event `login_profile` comes after that would be decided. |
| A plugin can send a packet to a client at any time from the handshake on, and answers the request of a login plugin of its own. | Before somebody is in the game a packet only goes out while one of the plugin's handlers has a packet of theirs, after the login. Any other is left out, and the log says so. | Taking packets for connections in the configuration from anywhere, and requests of plugins in the login. |
| The channel of a player who leaves is closed by the time of `PlayerQuitEvent`. | It's closed at the end of that tick. | Telling the plugin of the closed connection before the event. |
| `Channel.localAddress()` is the server's address the client came in at. | It's the address in `server-ip`, or `127.0.0.1` where that's empty. | The server telling plugins the address of its end of each connection. |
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
| A plugin's class that extends one of Minecraft's mobs is that mob: whatever method it has of its own takes the place of the game's. | Of an entity in the world the plugin is asked for `tick`, `travel`, `registerGoals`, `getAmbientSound`, `getHurtSound`, `getDeathSound`, `getStepSound`, `playStepSound`, and `maxUpStep` where it isn't alive. Others it has of its own, such as `getName` or `convertsInWater`, are only used by the plugin itself. The game's tick runs apart from the plugin's, so what comes after `super.tick()` finds the entity as it was before. How it sounds when it's hurt or dies is asked once a second. | More of these methods asked for, and a tick of the server's that a plugin can start. |
