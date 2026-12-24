# Known differences from Paper

What a converted plugin gets that a running Paper 26.4.1 was recorded to do otherwise, and what the same would take.

## Items and their metas in a configuration

| On Paper | In a converted plugin | What the same would take |
| --- | --- | --- |
| A fault in the SNBT under `PublicBukkitValues` is logged with the words and the position of Mojang's parser. | The same exception is logged and the meta is null as there, but the class, the words and the position of its cause are those of Calx's `std.nbt`. | An SNBT parser of the library's own that finds its faults where Mojang's does, in every plugin that reads items from a configuration. |
| `1e400` under `PublicBukkitValues` is read as the text `1`. | It's a fault, since it's too big for a double, and the meta is null. | The same parser. |
| An `internal` with the data of another block entity than the item's block logs an `IllegalStateException` that starts with "Invalid block entity". | The item is the same, and nothing is logged. | The text of the block and of the class of its block entity, for one line on the console. |
