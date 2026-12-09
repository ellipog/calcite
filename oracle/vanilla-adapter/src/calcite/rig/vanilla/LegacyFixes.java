package calcite.rig.vanilla;

import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonNull;
import com.google.gson.JsonObject;
import com.google.gson.JsonPrimitive;
import com.mojang.datafixers.DSL;
import com.mojang.datafixers.DataFix;
import com.mojang.datafixers.DataFixer;
import com.mojang.datafixers.schemas.Schema;
import com.mojang.serialization.Dynamic;
import com.mojang.serialization.JsonOps;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.lang.classfile.ClassFile;
import java.lang.classfile.ClassModel;
import java.lang.classfile.constantpool.PoolEntry;
import java.lang.classfile.constantpool.StringEntry;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.function.Function;
import net.minecraft.SharedConstants;
import net.minecraft.server.Bootstrap;
import net.minecraft.util.datafix.DataFixers;
import net.minecraft.util.datafix.fixes.References;
import net.minecraft.util.datafix.fixes.AdvancementsRenameFix;
import net.minecraft.util.datafix.fixes.BlockStateData;
import net.minecraft.util.datafix.fixes.ItemIdFix;
import net.minecraft.util.datafix.fixes.ItemStackTheFlatteningFix;
import net.minecraft.util.datafix.fixes.LegacyBlockRenameFix;
import net.minecraft.util.datafix.fixes.NamespacedStringRenameFix;
import net.minecraft.util.datafix.fixes.NamespacedTypeRenameFix;
import net.minecraft.util.datafix.fixes.SimplestEntityRenameFix;
import net.minecraft.util.datafix.fixes.StatsCounterFix;
import net.minecraft.util.datafix.fixes.StatsRenameFix;

/**
 * Writes the tables vanilla's data fixes before 1.17 (data version 2700) work from, to the JSON
 * file named by its first argument: each fix before 2700 in the fixer's order, with what it
 * renames where it's a rename of items, blocks, entities, biomes, recipes, advancements or
 * statistics; {@code StatsCounterFix}'s tables; the flattening's block states
 * ({@code BlockStateData}) and items ({@code ItemStackTheFlatteningFix}); and the item IDs of
 * {@code ItemIdFix}. Run by oracle/datagen/legacy_fixes.calx, which makes
 * src/datafix/legacy_tables.calx from it.
 *
 * <p>A rename's table is read by what it does, not copied from its source: the names it's asked
 * about are those its function holds (the keys of a map it closes over, or the names it compares
 * with) and its class's static maps, and the table has each one it gives back changed.
 */
public final class LegacyFixes {
    private static final int LAST = 27000;

    private LegacyFixes() {}

    public static void main(String[] args) throws IOException, ReflectiveOperationException {
        if (args.length != 1) {
            throw new IllegalArgumentException("usage: LegacyFixes OUTPUT.json");
        }
        SharedConstants.tryDetectVersion();
        Bootstrap.bootStrap();
        JsonObject out = new JsonObject();
        out.addProperty("game_version", SharedConstants.getCurrentVersion().name());
        out.add("fixes", fixes(DataFixers.getDataFixer()));
        out.add("stats_counter", statsCounter());
        out.add("block_states", blockStates());
        out.add("item_flattening", itemFlattening());
        out.add("item_ids", itemIds());
        out.add("tables", tables());
        String text = new GsonBuilder().disableHtmlEscaping().setPrettyPrinting().create().toJson(out);
        Files.writeString(Path.of(args[0]), text + "\n", StandardCharsets.UTF_8);
    }

    // Each fix before 2700, in the fixer's order: its key, its class, and what it renames.
    private static JsonArray fixes(DataFixer fixer) throws ReflectiveOperationException {
        List<DataFix> all = null;
        for (Field f : fixer.getClass().getDeclaredFields()) {
            if (List.class.isAssignableFrom(f.getType())) {
                f.setAccessible(true);
                List<?> list = (List<?>) f.get(fixer);
                if (!list.isEmpty() && list.get(0) instanceof DataFix) {
                    List<DataFix> fixes = new ArrayList<>();
                    for (Object o : list) {
                        fixes.add((DataFix) o);
                    }
                    all = fixes;
                }
            }
        }
        if (all == null) {
            throw new IllegalStateException("no list of fixes in " + fixer.getClass());
        }
        // Every fix's rename is asked about every name any of them might rename: those their
        // functions close over and their classes' static maps hold, and the string constants of
        // `DataFixers`, where the renames' lambdas are, and of each fix's class.
        Set<String> asked = new TreeSet<>(literals(DataFixers.class));
        List<JsonObject> objects = new ArrayList<>();
        List<String> kinds = new ArrayList<>();
        List<Function<String, String>> renamers = new ArrayList<>();
        for (DataFix fix : all) {
            int key = versionKey(fix);
            if (key >= LAST) {
                continue;
            }
            JsonObject o = new JsonObject();
            o.addProperty("key", key);
            String cls = fix.getClass().getName();
            o.addProperty("class", cls.substring(cls.lastIndexOf('.') + 1));
            for (Class<?> c = fix.getClass(); c != null && c.getName().startsWith("net.minecraft."); c = c.getSuperclass()) {
                asked.addAll(literals(c));
            }
            String kind = null;
            Function<String, String> rename = null;
            if (fix instanceof NamespacedStringRenameFix) {
                DSL.TypeReference ref = (DSL.TypeReference) field(fix, NamespacedStringRenameFix.class, "namespacedStringType");
                kind = ref == References.ITEM_NAME ? "item" : ref == References.FLUID_NAME ? "fluid" : ref.typeName();
                rename = captured(fix, asked);
            } else if (fix instanceof LegacyBlockRenameFix) {
                kind = "block";
                rename = captured(fix, asked);
            } else if (fix instanceof NamespacedTypeRenameFix) {
                kind = ((DSL.TypeReference) field(fix, NamespacedTypeRenameFix.class, "type")).typeName();
                rename = captured(fix, asked);
            } else if (fix instanceof AdvancementsRenameFix) {
                kind = "advancement";
                rename = captured(fix, asked);
            } else if (fix instanceof StatsRenameFix) {
                kind = "stat";
                @SuppressWarnings("unchecked")
                Map<String, String> renames = (Map<String, String>) field(fix, StatsRenameFix.class, "renames");
                asked.addAll(renames.keySet());
                rename = name -> renames.getOrDefault(name, name);
            } else if (fix instanceof SimplestEntityRenameFix) {
                kind = "entity";
                Method m = fix.getClass().getDeclaredMethod("rename", String.class);
                m.setAccessible(true);
                staticNames(fix.getClass(), asked);
                rename = name -> {
                    try {
                        return (String) m.invoke(fix, name);
                    } catch (ReflectiveOperationException e) {
                        throw new IllegalStateException(e);
                    }
                };
            }
            if (kind != null && rename == null) {
                throw new IllegalStateException("no rename found in " + cls + " at " + key);
            }
            objects.add(o);
            kinds.add(kind);
            renamers.add(rename);
        }
        JsonArray out = new JsonArray();
        for (int i = 0; i < objects.size(); i++) {
            JsonObject o = objects.get(i);
            if (kinds.get(i) != null) {
                JsonObject renames = new JsonObject();
                for (String name : asked) {
                    String to = renamers.get(i).apply(name);
                    if (!to.equals(name)) {
                        renames.addProperty(name, to);
                    }
                }
                o.addProperty("kind", kinds.get(i));
                o.add("renames", renames);
            }
            out.add(o);
        }
        return out;
    }

    // The string constants in `cls`'s class file.
    private static Set<String> literals(Class<?> cls) {
        Set<String> out = new TreeSet<>();
        String resource = cls.getName().replace('.', '/') + ".class";
        try (InputStream in = cls.getClassLoader().getResourceAsStream(resource)) {
            if (in == null) {
                return out;
            }
            ClassModel model = ClassFile.of().parse(in.readAllBytes());
            for (PoolEntry e : model.constantPool()) {
                if (e instanceof StringEntry s) {
                    out.add(s.stringValue());
                }
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return out;
    }

    private static int versionKey(DataFix fix) throws ReflectiveOperationException {
        Method m = DataFix.class.getDeclaredMethod("getVersionKey");
        m.setAccessible(true);
        return (Integer) m.invoke(fix);
    }

    // The function a rename fix holds, with the names it closes over put in `asked`.
    @SuppressWarnings("unchecked")
    private static Function<String, String> captured(Object fix, Set<String> asked) throws ReflectiveOperationException {
        for (Class<?> c = fix.getClass(); c != null && c != Object.class; c = c.getSuperclass()) {
            for (Field f : c.getDeclaredFields()) {
                if (Modifier.isStatic(f.getModifiers()) || !Function.class.isAssignableFrom(f.getType())) {
                    continue;
                }
                f.setAccessible(true);
                Function<String, String> fn = (Function<String, String>) f.get(fix);
                closedOver(fn, asked, 0);
                staticNames(fix.getClass(), asked);
                return fn;
            }
        }
        return null;
    }

    // The names a function closes over: the keys of its maps, and its strings, through the
    // functions it closes over in turn.
    private static void closedOver(Object fn, Set<String> asked, int depth) throws ReflectiveOperationException {
        if (depth > 3) {
            return;
        }
        for (Field f : fn.getClass().getDeclaredFields()) {
            if (Modifier.isStatic(f.getModifiers())) {
                continue;
            }
            f.setAccessible(true);
            Object v = f.get(fn);
            if (v instanceof String s) {
                asked.add(s);
            } else if (v instanceof Map<?, ?> m) {
                for (Object k : m.keySet()) {
                    if (k instanceof String s) {
                        asked.add(s);
                    }
                }
            } else if (v instanceof Function<?, ?>) {
                closedOver(v, asked, depth + 1);
            }
        }
    }

    // The keys of `cls`'s static maps of names.
    private static void staticNames(Class<?> cls, Set<String> asked) throws ReflectiveOperationException {
        for (Field f : cls.getDeclaredFields()) {
            if (!Modifier.isStatic(f.getModifiers()) || !Map.class.isAssignableFrom(f.getType())) {
                continue;
            }
            f.setAccessible(true);
            Object v = f.get(null);
            if (v instanceof Map<?, ?> m) {
                for (Object k : m.keySet()) {
                    if (k instanceof String s) {
                        asked.add(s);
                    }
                }
            }
        }
    }

    private static Object field(Object owner, Class<?> cls, String name) throws ReflectiveOperationException {
        Field f = cls.getDeclaredField(name);
        f.setAccessible(true);
        return f.get(owner);
    }

    private static Object staticField(Class<?> cls, String name) throws ReflectiveOperationException {
        Field f = cls.getDeclaredField(name);
        f.setAccessible(true);
        return f.get(null);
    }

    private static JsonObject stringMap(Map<?, ?> m) {
        JsonObject o = new JsonObject();
        for (Map.Entry<?, ?> e : new TreeMap<>(m).entrySet()) {
            o.addProperty(e.getKey().toString(), e.getValue().toString());
        }
        return o;
    }

    private static JsonArray stringSet(Collection<?> c) {
        JsonArray a = new JsonArray();
        TreeSet<String> sorted = new TreeSet<>();
        for (Object o : c) {
            sorted.add(o.toString());
        }
        for (String s : sorted) {
            a.add(s);
        }
        return a;
    }

    // `StatsCounterFix`'s tables.
    private static JsonObject statsCounter() throws ReflectiveOperationException {
        JsonObject o = new JsonObject();
        o.add("custom", stringMap((Map<?, ?>) staticField(StatsCounterFix.class, "CUSTOM_MAP")));
        o.add("items", stringMap((Map<?, ?>) staticField(StatsCounterFix.class, "ITEM_KEYS")));
        o.add("entity_keys", stringMap((Map<?, ?>) staticField(StatsCounterFix.class, "ENTITY_KEYS")));
        o.add("entities", stringMap((Map<?, ?>) staticField(StatsCounterFix.class, "ENTITIES")));
        o.add("skip", stringSet((Collection<?>) staticField(StatsCounterFix.class, "SKIP")));
        o.add("special_criteria", stringSet((Collection<?>) staticField(StatsCounterFix.class, "SPECIAL_OBJECTIVE_CRITERIA")));
        return o;
    }

    // `BlockStateData`: each legacy block ID and data value's state, as JSON, by `id << 4 | data`;
    // each block's default; and the legacy names' IDs.
    private static JsonObject blockStates() throws ReflectiveOperationException {
        JsonObject o = new JsonObject();
        o.add("states", dynamics((Dynamic<?>[]) staticField(BlockStateData.class, "MAP")));
        o.add("defaults", dynamics((Dynamic<?>[]) staticField(BlockStateData.class, "BLOCK_DEFAULTS")));
        // Which of those are the same object, as `ChunkPalettedStorageFix`'s palettes tell them
        // apart: the first ID whose state is the very one `getTag` gives, air's for none.
        Dynamic<?>[] map = (Dynamic<?>[]) staticField(BlockStateData.class, "MAP");
        JsonArray identities = new JsonArray();
        for (int i = 0; i < map.length; i++) {
            int first = 0;
            if (map[i] != null) {
                for (int j = 0; j <= i; j++) {
                    if (map[j] == map[i]) {
                        first = j;
                        break;
                    }
                }
            }
            identities.add(first);
        }
        o.add("identities", identities);
        Map<?, ?> byName = (Map<?, ?>) staticField(BlockStateData.class, "ID_BY_OLD_NAME");
        JsonObject names = new JsonObject();
        for (Map.Entry<?, ?> e : new TreeMap<>(byName).entrySet()) {
            names.addProperty(e.getKey().toString(), (Integer) e.getValue());
        }
        o.add("ids_by_name", names);
        return o;
    }

    private static JsonArray dynamics(Dynamic<?>[] all) {
        JsonArray a = new JsonArray();
        for (Dynamic<?> d : all) {
            if (d == null) {
                a.add(JsonNull.INSTANCE);
            } else {
                JsonElement j = d.convert(JsonOps.INSTANCE).getValue();
                a.add(new JsonPrimitive(j.toString()));
            }
        }
        return a;
    }

    // `ItemStackTheFlatteningFix`: each `name.damage`'s flattened name, and the items whose damage
    // stays as `Damage`.
    private static JsonObject itemFlattening() throws ReflectiveOperationException {
        JsonObject o = new JsonObject();
        o.add("names", stringMap((Map<?, ?>) staticField(ItemStackTheFlatteningFix.class, "MAP")));
        o.add("damage_ids", stringSet((Collection<?>) staticField(ItemStackTheFlatteningFix.class, "DAMAGE_IDS")));
        return o;
    }

    // The fixes' other static tables before the flattening, each by the name the Calx tables give
    // it: the class (nested classes after a `$`), in `fixes` unless it names its package, and its
    // field.
    private static final String[][] TABLES = {
        {"v99_block_entities", "schemas.V99", "ITEM_TO_BLOCKENTITY"},
        {"v99_entities", "schemas.V99", "ITEM_TO_ENTITY"},
        {"old_state_ids", "BlockStateData", "ID_BY_OLD"},
        {"entity_block_ids", "EntityBlockStateFix", "MAP"},
        {"spawn_egg_items", "ItemStackSpawnEggFix", "MAP"},
        {"enchantment_names", "ItemStackEnchantmentNamesFix", "MAP"},
        {"painting_motives", "EntityPaintingMotiveFix", "MAP"},
        {"nameable_block_entities", "BlockEntityCustomNameToComponentFix", "NAMEABLE_BLOCK_ENTITIES"},
        {"chunk_virtual", "ChunkPalettedStorageFix$MappingConstants", "VIRTUAL"},
        {"chunk_fix", "ChunkPalettedStorageFix$MappingConstants", "FIX"},
        {"flower_pots", "ChunkPalettedStorageFix$MappingConstants", "FLOWER_POT_MAP"},
        {"skulls", "ChunkPalettedStorageFix$MappingConstants", "SKULL_MAP"},
        {"doors", "ChunkPalettedStorageFix$MappingConstants", "DOOR_MAP"},
        {"note_blocks", "ChunkPalettedStorageFix$MappingConstants", "NOTE_BLOCK_MAP"},
        {"dye_colors", "ChunkPalettedStorageFix$MappingConstants", "DYE_COLOR_MAP"},
        {"beds", "ChunkPalettedStorageFix$MappingConstants", "BED_BLOCK_MAP"},
        {"banners", "ChunkPalettedStorageFix$MappingConstants", "BANNER_BLOCK_MAP"},
        {"leaves", "LeavesFix", "LEAVES"},
        {"logs", "LeavesFix", "LOGS"},
        {"entity_ids", "EntityIdFix", "ID_MAP"},
        {"block_entity_ids", "BlockEntityIdFix", "ID_MAP"},
        {"spawn_egg_entities", "ItemSpawnEggFix", "ID_TO_ENTITY"},
        {"potions", "ItemPotionFix", "POTIONS"},
        {"shulker_boxes", "ItemShulkerBoxColorFix", "NAMES_BY_COLOR"},
        {"flat_biomes", "LevelDataGeneratorOptionsFix", "MAP"},
    };

    // Each of `TABLES`: a map as `keys` and `values`, a set, a bit set or an array as `values`;
    // block states as JSON, a legacy one used as a key with its properties sorted.
    private static JsonObject tables() throws ReflectiveOperationException {
        JsonObject out = new JsonObject();
        for (String[] t : TABLES) {
            Class<?> cls = Class.forName("net.minecraft.util.datafix." + (t[1].contains(".") ? t[1] : "fixes." + t[1]));
            Object v = staticField(cls, t[2]);
            JsonObject o = new JsonObject();
            JsonArray keys = new JsonArray();
            JsonArray values = new JsonArray();
            if (v instanceof Map<?, ?> m) {
                TreeMap<String, String> sorted = new TreeMap<>();
                for (Map.Entry<?, ?> e : m.entrySet()) {
                    sorted.put(text(e.getKey(), true), text(e.getValue(), false));
                }
                for (Map.Entry<String, String> e : sorted.entrySet()) {
                    keys.add(e.getKey());
                    values.add(e.getValue());
                }
                o.add("keys", keys);
            } else if (v instanceof java.util.BitSet b) {
                for (int i = b.nextSetBit(0); i >= 0; i = b.nextSetBit(i + 1)) {
                    values.add(Integer.toString(i));
                }
            } else if (v instanceof Collection<?> c) {
                TreeSet<String> sorted = new TreeSet<>();
                for (Object e : c) {
                    sorted.add(text(e, false));
                }
                for (String s : sorted) {
                    values.add(s);
                }
            } else if (v instanceof Object[] a) {
                for (Object e : a) {
                    values.add(e == null ? "" : text(e, false));
                }
            } else {
                throw new IllegalStateException("no table in " + t[1] + "." + t[2]);
            }
            o.add("values", values);
            out.add(t[0], o);
        }
        return out;
    }

    // A table's key or value as text: a block state as JSON, a key's properties sorted.
    private static String text(Object o, boolean key) {
        if (o instanceof Dynamic<?> d) {
            JsonElement j = d.convert(JsonOps.INSTANCE).getValue();
            if (key && j.isJsonObject() && j.getAsJsonObject().has("Properties")) {
                JsonObject sorted = new JsonObject();
                TreeMap<String, JsonElement> props = new TreeMap<>();
                for (Map.Entry<String, JsonElement> e : j.getAsJsonObject().getAsJsonObject("Properties").entrySet()) {
                    props.put(e.getKey(), e.getValue());
                }
                JsonObject p = new JsonObject();
                for (Map.Entry<String, JsonElement> e : props.entrySet()) {
                    p.add(e.getKey(), e.getValue());
                }
                sorted.add("Name", j.getAsJsonObject().get("Name"));
                sorted.add("Properties", p);
                return sorted.toString();
            }
            return j.toString();
        }
        return o.toString();
    }

    // `ItemIdFix`: each numeric item ID's name.
    private static JsonObject itemIds() throws ReflectiveOperationException {
        Map<?, ?> m = (Map<?, ?>) staticField(ItemIdFix.class, "ITEM_NAMES");
        TreeMap<Integer, String> sorted = new TreeMap<>();
        for (Map.Entry<?, ?> e : m.entrySet()) {
            sorted.put((Integer) e.getKey(), e.getValue().toString());
        }
        JsonObject o = new JsonObject();
        for (Map.Entry<Integer, String> e : sorted.entrySet()) {
            o.addProperty(Integer.toString(e.getKey()), e.getValue());
        }
        return o;
    }
}
