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

## Random numbers

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `nextGaussian()` of a `SplittableRandom` with a seed, or of a plugin's own `RandomGenerator`, comes from McFarland's tables. | It's spread the same, but the numbers are others. `Random.nextGaussian()` gives Java's own. | Those tables, 8 KB in each plugin that asks. |
| `RandomGenerator.of` starts its generators from numbers nobody can foretell. | The same, by the algorithm of that name. `RandomGeneratorFactory`, which can give one a seed, isn't there. | A recording of what Java makes of a seed for each of ten algorithms. |

## Requests to the web

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| `HttpClient.Builder` takes a proxy, an `Authenticator`, a `CookieHandler`, an `SSLContext`, `SSLParameters` and an address of its own to send from. | Each throws an `UnsupportedOperationException` that says what isn't done yet, and what works instead. `ProxySelector.getDefault()`, `NO_PROXY` and `SSLContext.getDefault()` are taken, as they ask for what a client does anyway. | The server's own client taking them, which sends every plugin's requests. |
| `BodyPublishers.ofFile` and `ofInputStream` are read as the request is sent. | They're read as the publisher is made. | A request that waits for its body as well as for its answer. |

## Arguments of commands

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| The message of `ArgumentTypes.signedMessage()` has the signature of the player's client, where it signs them. This is from Paper's documentation, not recorded. | It's always a message without one, as Paper gives for the console. The client is shown a text up to the end of the line. | The argument shown to the client as Minecraft's `message`, so it signs it, and the signature handed on to the plugin. |
| The server stops when a plugin's `requires` throws as the commands are sent or as the console types one. A player's client gets no commands, and a line with that word is answered with nothing. | The exception is logged, once for each `requires` until the next reload, and it counts as false: the client gets the commands without that word, and typing it says so, as for any word that isn't known. | Nothing: no plugin can rely on a server that stops. |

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
