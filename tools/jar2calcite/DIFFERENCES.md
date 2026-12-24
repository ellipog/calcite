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

## Entities

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `damage` called in the handler of an event about a hit is dealt inside that hit, so both hurt in full. | It's dealt once the hit is over, so the first hit's ten ticks hold against it, and only what's past that hit counts. A zombie that's hit for 6, with 3 more inside that, loses 5.9 health and not 8.9. | A hit inside a hit, with the entity lent out twice. |
| `damage`, `setHealth(0)` and `kill` that end an entity have its death told and its drops on the ground as they return. | It's dead with no health from then on, but its death is told and its drops fall once the plugin's call is over. All damage waits like that while another plugin, converted by itself, listens for it, since that one may refuse it. The health it leaves is there to read at once. | Calling other plugins while a call waits. |
| Every plugin hears of an entity while `spawn` runs, and one it's refused by isn't there as `spawn` returns. | Plugins converted together do. Any other hears of it once the call is over, and takes it away again if it refuses it. | The same. |
| `teleport` in the handler of an event about a hit moves a mob at once, so the hit pushes it from its new place. | It moves once the hit is over. It's pushed from its old place, and the move takes that speed away again. | Moving an entity in the middle of its own tick. |
| Effects, equipment and passengers that a plugin changes in the handler of an event about a hit are there at once for every plugin. | They're there at once for the plugin itself, and for others once the hit is over. | The same. |
| A plugin that listens for `EntityDamageEvent` hears of a blow at an invisible armor stand, cancelled before anyone has a say. | It doesn't. | The server telling of a blow that never does anything. |
| `EntityCombustEvent` comes for boats, armor stands and small fireballs too. | It comes for mobs, players, items and orbs. | The server asking before it sets the others alight. |
| `spigot().respawn()` brings a player back before it returns, also in `PlayerDeathEvent`. | It does in a command, a task and the like. In the handler of an event it's once the event is over. | A respawn in the middle of a hit. |
| `sleep` and `wakeup` have `PlayerBedEnterEvent` and `PlayerBedLeaveEvent` told while they run, and one that refuses the first keeps the player up. | The player lies down or gets up all the same, and nobody hears of it. | The server asking the other plugins in the middle of a call, as it does for a respawn. |
| `getLastPlayed`, `getFirstPlayed`, `getLastLogin` and `getLastSeen` of a player who isn't on the server are 0 where the file has no `bukkit` or `Paper` tag. | They're the time the file was last written. | Nothing: a plugin that removes who's been away for long would remove everybody a server had before it changed to Calcite. |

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

## Numbers

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `Math.sin`, `cos`, `tan`, `log` and `pow` come from Java, which works them out in another way on each kind of processor. | They can differ from those in the last digit. `StrictMath` gives the same as Java's. | Nothing: Java itself doesn't give the same everywhere. |

## Statistics for plugins' authors

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A plugin with bStats or FastStats sends its author what server it's on, once it has written `plugins/bStats/config.yml` or `plugins/faststats/config.properties`, and FastStats says so in the log at the first start. | Both read that they're off, so nothing is sent, no file is written and nothing is logged. | Nothing, it's meant: they'd report a version of Java, a system and a number of cores that the library makes up, and count a Paper server that isn't there. |
