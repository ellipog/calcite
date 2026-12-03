package calcite.rig.vanilla;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.mojang.serialization.Dynamic;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;
import java.util.zip.DeflaterOutputStream;
import java.util.zip.GZIPInputStream;
import java.util.zip.InflaterInputStream;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.NbtAccounter;
import net.minecraft.nbt.NbtIo;
import net.minecraft.nbt.NbtOps;
import net.minecraft.nbt.Tag;
import net.minecraft.nbt.TagParser;
import net.minecraft.util.datafix.DataFixers;
import net.minecraft.util.worldupdate.UpgradeProgress;
import net.minecraft.world.level.storage.LevelStorageSource;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.core.LogEvent;
import org.apache.logging.log4j.core.Logger;
import org.apache.logging.log4j.core.appender.AbstractAppender;
import org.apache.logging.log4j.core.config.Property;

/**
 * `filefix`: a world saved by an older game, upgraded as `Main` upgrades it as the server starts:
 * opened with `validateAndCreateAccess`, its level data read with
 * `getUnfixedDataTagWithFallback`, then `DataFixers.getFileFixer().fix`, which runs the file
 * fixes on a copy-on-write view of the world, stages the result in `filefix/new_world` and swaps
 * it in for the world's folder.
 *
 * <p>Input `{"files": [{"path": p, "snbt": s} | {"path": p, "text": t} | {"path": p, "chunks":
 * [{"x": x, "z": z, "snbt": s}]}], "dirs": [p]}`: the world's files, a gzipped NBT file from
 * SNBT, a file of UTF-8 text or a region file of chunks by their places in it, and empty folders,
 * each path in `world` with `/` between names. Output: `lines`, what was logged as `LEVEL
 * message` with the universe's path taken out, `/` between names and the progress lines left out,
 * since they're timed; `threw`, what `fix` threw, if it did; `level`, the level data it gave, as
 * SNBT; and `tree`, every folder and file in the universe afterwards, sorted, a region file as its
 * chunks, another file as SNBT if it's gzipped NBT, else as text. A `level.dat`'s `LastPlayed`,
 * and the given level data's, is 0, as it's the clock's.
 */
final class FileFixProbe implements Probe {
    @Override
    public String name() {
        return "filefix";
    }

    @Override
    public int version() {
        return 3;
    }

    @Override
    public Result run(JsonObject input, List<byte[]> blobs) throws Exception {
        // Built before anything is logged, since building it logs.
        DataFixers.getDataFixer();
        Path universe = Files.createTempDirectory("calcite-filefix");
        Path world = universe.resolve("world");
        Files.createDirectories(world);
        Lines lines = new Lines(universe.toString() + File.separator);
        Logger root = (Logger) LogManager.getRootLogger();
        JsonObject output = new JsonObject();
        try {
            if (input.has("dirs")) {
                for (JsonElement d : Args.array(input, "dirs")) {
                    Files.createDirectories(inside(world, Args.asString(d, "a folder")));
                }
            }
            for (JsonElement e : Args.array(input, "files")) {
                if (!e.isJsonObject()) {
                    throw new CaseError("a file isn't an object");
                }
                JsonObject f = e.getAsJsonObject();
                Path file = inside(world, Args.string(f, "path"));
                Files.createDirectories(file.getParent());
                if (f.has("chunks")) {
                    Files.write(file, region(Args.array(f, "chunks")));
                } else if (f.has("snbt")) {
                    CompoundTag tag;
                    try {
                        tag = TagParser.parseCompoundFully(Args.string(f, "snbt"));
                    } catch (Exception ex) {
                        throw new CaseError("`snbt` doesn't parse: " + ex.getMessage());
                    }
                    NbtIo.writeCompressed(tag, file);
                } else {
                    Files.writeString(file, Args.string(f, "text"), StandardCharsets.UTF_8);
                }
            }
            root.addAppender(lines);
            LevelStorageSource.LevelStorageAccess access = LevelStorageSource.createDefault(universe).validateAndCreateAccess("world");
            try {
                Dynamic<?> unfixed = access.getUnfixedDataTagWithFallback();
                try {
                    Dynamic<?> fixed = DataFixers.getFileFixer().fix(access, unfixed, new UpgradeProgress());
                    Tag tag = fixed.convert(NbtOps.INSTANCE).getValue();
                    if (tag instanceof CompoundTag c && c.contains("LastPlayed")) {
                        c.putLong("LastPlayed", 0L);
                    }
                    output.addProperty("level", tag.toString());
                } catch (RuntimeException ex) {
                    output.addProperty("threw", lines.normal(ex.getClass().getName() + ": " + ex.getMessage()));
                }
            } finally {
                access.close();
            }
        } finally {
            root.removeAppender(lines);
        }
        JsonArray logged = new JsonArray();
        for (LogEvent event : lines.taken) {
            String message = lines.normal(event.getMessage().getFormattedMessage());
            if (!message.startsWith("Upgrading progress: ")) {
                logged.add(event.getLevel().name() + " " + message);
            }
        }
        output.add("lines", logged);
        JsonArray tree = new JsonArray();
        List<Path> paths;
        try (Stream<Path> walk = Files.walk(universe)) {
            paths = new ArrayList<>(walk.filter(p -> !p.equals(universe)).toList());
        }
        paths.sort(Comparator.comparing(p -> universe.relativize(p).toString().replace(File.separatorChar, '/')));
        for (Path p : paths) {
            JsonObject entry = new JsonObject();
            String name = universe.relativize(p).toString().replace(File.separatorChar, '/');
            entry.addProperty("path", name);
            if (Files.isDirectory(p)) {
                entry.addProperty("dir", true);
            } else {
                byte[] bytes = Files.readAllBytes(p);
                if (name.endsWith(".mca")) {
                    entry.add("chunks", chunks(bytes));
                    tree.add(entry);
                    continue;
                }
                CompoundTag nbt = null;
                try {
                    nbt = NbtIo.readCompressed(new ByteArrayInputStream(bytes), NbtAccounter.unlimitedHeap());
                } catch (Exception ex) {
                    nbt = null;
                }
                if (nbt != null) {
                    if (p.getFileName().toString().equals("level.dat") && nbt.get("Data") instanceof CompoundTag data && data.contains("LastPlayed")) {
                        data.putLong("LastPlayed", 0L);
                    }
                    entry.addProperty("snbt", nbt.toString());
                } else {
                    entry.addProperty("text", new String(bytes, StandardCharsets.UTF_8));
                }
            }
            tree.add(entry);
        }
        output.add("tree", tree);
        try (Stream<Path> walk = Files.walk(universe)) {
            for (Path p : walk.sorted(Comparator.reverseOrder()).toList()) {
                Files.delete(p);
            }
        }
        return Result.ok(output);
    }

    /** A region file holding each chunk at its place, zlib-compressed, from the third sector on. */
    private static byte[] region(JsonArray chunks) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(new byte[8192]);
        int[] offsets = new int[1024];
        int sector = 2;
        for (JsonElement e : chunks) {
            if (!e.isJsonObject()) {
                throw new CaseError("a chunk isn't an object");
            }
            JsonObject c = e.getAsJsonObject();
            int x = Args.asInt(Args.field(c, "x"), "`x`");
            int z = Args.asInt(Args.field(c, "z"), "`z`");
            // What the region file holds after the chunk's length: its compression's ID, then its
            // data, given as it is by `raw`, or the compound `snbt` zlib-compressed (CAL-740).
            byte[] stored;
            if (c.has("raw")) {
                try {
                    stored = Base64.getDecoder().decode(Args.string(c, "raw"));
                } catch (IllegalArgumentException ex) {
                    throw new CaseError("a chunk's `raw` isn't base64");
                }
            } else {
                CompoundTag tag;
                try {
                    tag = TagParser.parseCompoundFully(Args.string(c, "snbt"));
                } catch (Exception ex) {
                    throw new CaseError("a chunk's `snbt` doesn't parse: " + ex.getMessage());
                }
                ByteArrayOutputStream raw = new ByteArrayOutputStream();
                raw.write(2);
                try (DataOutputStream data = new DataOutputStream(new DeflaterOutputStream(raw))) {
                    NbtIo.write(tag, data);
                }
                stored = raw.toByteArray();
            }
            ByteBuffer head = ByteBuffer.allocate(4);
            head.putInt(stored.length);
            out.write(head.array());
            out.write(stored);
            int length = 4 + stored.length;
            int count = (length + 4095) / 4096;
            out.write(new byte[count * 4096 - length]);
            offsets[(x & 31) + (z & 31) * 32] = sector << 8 | count;
            sector += count;
        }
        byte[] bytes = out.toByteArray();
        ByteBuffer header = ByteBuffer.wrap(bytes);
        for (int i = 0; i < 1024; i++) {
            header.putInt(i * 4, offsets[i]);
        }
        return bytes;
    }

    /** Each chunk a region file's header has a place for, in the header's order. */
    private static JsonArray chunks(byte[] bytes) {
        JsonArray out = new JsonArray();
        ByteBuffer file = ByteBuffer.wrap(bytes);
        for (int i = 0; i < 1024 && i * 4 + 4 <= bytes.length; i++) {
            int offset = file.getInt(i * 4);
            if (offset == 0) {
                continue;
            }
            JsonObject chunk = new JsonObject();
            chunk.addProperty("x", i % 32);
            chunk.addProperty("z", i / 32);
            CompoundTag tag = null;
            try {
                int start = (offset >>> 8) * 4096;
                int length = file.getInt(start);
                byte kind = bytes[start + 4];
                InputStream in = new ByteArrayInputStream(bytes, start + 5, length - 1);
                InputStream stream = switch (kind) {
                    case 1 -> new GZIPInputStream(in);
                    case 2 -> new InflaterInputStream(in);
                    case 3 -> in;
                    default -> null;
                };
                if (stream != null) {
                    try (DataInputStream data = new DataInputStream(stream)) {
                        tag = NbtIo.read(data);
                    }
                }
            } catch (Exception ex) {
                tag = null;
            }
            if (tag != null) {
                chunk.addProperty("snbt", tag.toString());
            } else {
                chunk.addProperty("unreadable", true);
            }
            out.add(chunk);
        }
        return out;
    }

    private static Path inside(Path world, String name) {
        Path file = world.resolve(name).normalize();
        if (!file.startsWith(world) || file.equals(world)) {
            throw new CaseError("`" + name + "` isn't a path in the world");
        }
        return file;
    }

    /** What vanilla logs, with the universe's path taken out and `/` between names. */
    private static final class Lines extends AbstractAppender {
        final List<LogEvent> taken = new ArrayList<>();
        final String folder;

        Lines(String folder) {
            super("filefix-probe", null, null, true, Property.EMPTY_ARRAY);
            this.folder = folder;
            start();
        }

        @Override
        public void append(LogEvent event) {
            taken.add(event.toImmutable());
        }

        String normal(String text) {
            return text.replace(folder, "").replace(File.separatorChar, '/');
        }
    }
}
