package calcite.rig.vanilla;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.mojang.serialization.Dynamic;
import com.mojang.serialization.JsonOps;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.TreeMap;
import net.minecraft.SharedConstants;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.NbtAccounter;
import net.minecraft.nbt.NbtIo;
import net.minecraft.nbt.NbtUtils;
import net.minecraft.nbt.TagParser;
import net.minecraft.util.LenientJsonParser;
import net.minecraft.util.datafix.DataFixTypes;
import net.minecraft.util.datafix.DataFixers;
import net.minecraft.world.level.chunk.storage.SimpleRegionStorage;

/**
 * `datafix`: data saved by an older game, upgraded by vanilla's data fixers to 26.3's, as the
 * server upgrades it where it reads it. `type` is a `DataFixTypes` name in lower case, and each is
 * upgraded from the version and with what its reader gives it:
 *
 * <ul>
 *   <li>`structure`: `TemplateSource.readStructure`, from its `DataVersion`, 500 without one;
 *   <li>`chunk`: `ChunkMap.upgradeChunkTag`, through `SimpleRegionStorage.upgradeChunkTag`, from
 *       its `DataVersion`, -1 without one, with `dimension` and `generator` as its context;
 *   <li>`entity_chunk`: `EntityStorage`, the same from -1 with no context;
 *   <li>`poi_chunk`: `SectionStorage`, the same from 1945;
 *   <li>`player`: `PlayerDataStorage.load`, from -1;
 *   <li>`level`: `LevelStorageSource.readLevelDataTagFixed`, from -1;
 *   <li>`saved_data_*`: `SavedDataStorage.readTagFromDisk`, from 1343;
 *   <li>`stats`: `ServerStatsCounter.parse`, of JSON, from 1343;
 *   <li>`advancements`: `PlayerAdvancements`' codec, of JSON, with its `DataVersion` taken out,
 *       from 1343.
 * </ul>
 *
 * The NBT kinds' data is SNBT, or a gzipped NBT file as a blob, and the JSON kinds' is `json`.
 * `version` overrides the version it's upgraded from. The output is the upgraded data as SNBT or
 * JSON, or `loads: false` where the fixers throw.
 */
final class DatafixProbe implements Probe {
    @Override
    public String name() {
        return "datafix";
    }

    @Override
    public int version() {
        return 2;
    }

    @Override
    public Result run(JsonObject input, List<byte[]> blobs) throws IOException {
        String type = Args.string(input, "type");
        DataFixTypes fixType;
        try {
            fixType = DataFixTypes.valueOf(type.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new CaseError("unknown `type`: `" + type + "`");
        }
        int to = SharedConstants.getCurrentVersion().dataVersion().version();
        JsonObject output = new JsonObject();
        if (fixType == DataFixTypes.STATS || fixType == DataFixTypes.ADVANCEMENTS) {
            JsonElement json;
            try {
                json = LenientJsonParser.parse(Args.string(input, "json"));
            } catch (Exception e) {
                throw new CaseError("`json` doesn't parse: " + e.getMessage());
            }
            Dynamic<JsonElement> data = new Dynamic<>(JsonOps.INSTANCE, json);
            int from = input.has("version") ? (int) Args.int64(input, "version") : NbtUtils.getDataVersion(data, 1343);
            if (fixType == DataFixTypes.ADVANCEMENTS) {
                data = new Dynamic<>(JsonOps.INSTANCE, JsonOps.INSTANCE.remove(json, "DataVersion"));
            }
            Dynamic<JsonElement> fixed;
            try {
                fixed = fixType.update(DataFixers.getDataFixer(), data, from, to);
            } catch (RuntimeException e) {
                output.addProperty("loads", false);
                return Result.ok(output);
            }
            output.addProperty("json", sorted(fixed.getValue()).toString());
            return Result.ok(output);
        }
        CompoundTag tag;
        if (input.has("snbt")) {
            try {
                tag = TagParser.parseCompoundFully(Args.string(input, "snbt"));
            } catch (Exception e) {
                throw new CaseError("`snbt` doesn't parse: " + e.getMessage());
            }
        } else {
            tag = NbtIo.readCompressed(new ByteArrayInputStream(Args.oneBlob(blobs)), NbtAccounter.unlimitedHeap());
        }
        int fallback = switch (fixType) {
            case STRUCTURE -> 500;
            case POI_CHUNK -> 1945;
            case CHUNK, ENTITY_CHUNK, PLAYER, LEVEL -> -1;
            default -> 1343;
        };
        int from = input.has("version") ? (int) Args.int64(input, "version") : NbtUtils.getDataVersion(tag, fallback);
        CompoundTag fixed;
        try {
            boolean region = fixType == DataFixTypes.CHUNK || fixType == DataFixTypes.ENTITY_CHUNK || fixType == DataFixTypes.POI_CHUNK;
            if (region) {
                // `SimpleRegionStorage.upgradeChunkTag`: nothing for data as new as the game's,
                // else the context in, the fix, the context out and the game's version in.
                if (from >= to) {
                    fixed = tag;
                } else {
                    if (fixType == DataFixTypes.CHUNK) {
                        CompoundTag context = new CompoundTag();
                        context.putString("dimension", input.has("dimension") ? Args.string(input, "dimension") : "minecraft:overworld");
                        if (input.has("generator")) {
                            context.putString("generator", Args.string(input, "generator"));
                        }
                        SimpleRegionStorage.injectDatafixingContext(tag, context);
                    }
                    fixed = fixType.update(DataFixers.getDataFixer(), tag, from, to);
                    fixed.remove("__context");
                    NbtUtils.addDataVersion(fixed, to);
                }
            } else {
                fixed = fixType.update(DataFixers.getDataFixer(), tag, from, to);
            }
        } catch (RuntimeException e) {
            // A chunk's reader reports what the fixers throw as a crash; a template's logs it and
            // has none.
            output.addProperty("loads", false);
            return Result.ok(output);
        }
        output.addProperty("snbt", fixed.toString());
        return Result.ok(output);
    }

    // The JSON with each object's members sorted by name. A fix that renames keys collects them
    // into a hash map, so the order it leaves is the map's, and the game reads statistics and
    // advancements into maps, so the order has no effect.
    private static JsonElement sorted(JsonElement element) {
        if (element instanceof JsonObject object) {
            JsonObject out = new JsonObject();
            new TreeMap<>(object.asMap()).forEach((key, value) -> out.add(key, sorted(value)));
            return out;
        }
        if (element instanceof JsonArray array) {
            JsonArray out = new JsonArray();
            array.forEach(value -> out.add(sorted(value)));
            return out;
        }
        return element;
    }
}
