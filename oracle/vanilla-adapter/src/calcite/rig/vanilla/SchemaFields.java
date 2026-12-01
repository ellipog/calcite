package calcite.rig.vanilla;

import com.mojang.datafixers.DataFixUtils;
import com.mojang.datafixers.schemas.Schema;
import com.mojang.datafixers.types.Type;
import com.mojang.datafixers.types.constant.EmptyPart;
import com.mojang.datafixers.types.constant.EmptyPartPassthrough;
import com.mojang.datafixers.types.templates.Check;
import com.mojang.datafixers.types.templates.Hook;
import com.mojang.datafixers.types.templates.Named;
import com.mojang.datafixers.types.templates.Product;
import com.mojang.datafixers.types.templates.RecursivePoint;
import com.mojang.datafixers.types.templates.Sum;
import com.mojang.datafixers.types.templates.Tag;
import com.mojang.datafixers.types.templates.TaggedChoice;
import java.io.IOException;
import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.TreeSet;
import net.minecraft.SharedConstants;
import net.minecraft.server.Bootstrap;
import net.minecraft.util.datafix.DataFixers;
import net.minecraft.util.datafix.fixes.References;

/**
 * Writes the names of the fields DataFixerUpper reads into the type, at the top of each entity
 * type's data and a player's, in the schema of the data version given, to the JSON file named by
 * its first argument. Run by oracle/datagen/schema_fields.calx, which makes
 * src/datafix/typed_fields.calx from it: a fix that writes a remainder in place of the data, as
 * 4424's {@code AddFieldFix} does, keeps these and loses the rest.
 */
public final class SchemaFields {
    // Each field's kind, as `kindOf` gives it.
    private static final Map<String, String> KINDS = new TreeMap<>();

    private SchemaFields() {}

    public static void main(String[] args) throws IOException, ReflectiveOperationException {
        if (args.length < 1 || args.length > 2) {
            throw new IllegalArgumentException("usage: SchemaFields OUTPUT.json [DATA_VERSION]");
        }
        SharedConstants.tryDetectVersion();
        Bootstrap.bootStrap();
        // 4424's AddFieldFix reads the data in its input schema, 4423's.
        int version = args.length == 2 ? Integer.parseInt(args[1]) : 4423;
        Schema schema = DataFixers.getDataFixer().getSchema(DataFixUtils.makeKey(version));
        // An entity's type is the fields every entity has around a choice on its id of the fields
        // its own type has.
        Map<String, TreeSet<String>> entities = new TreeMap<>();
        TreeSet<String> common = new TreeSet<>();
        List<TaggedChoice.TaggedChoiceType<?>> choices = new ArrayList<>();
        fields(schema.getType(References.ENTITY), common, choices);
        if (choices.size() != 1) {
            throw new IllegalStateException("the entity type has " + choices.size() + " choices on its id, not one");
        }
        for (Map.Entry<?, ? extends Type<?>> e : choices.get(0).types().entrySet()) {
            TreeSet<String> names = new TreeSet<>(common);
            fields(e.getValue(), names, null);
            entities.put((String) e.getKey(), names);
        }
        // The entity tree is its passengers around the entity, whose own fields the entity's fix
        // reads.
        TreeSet<String> tree = new TreeSet<>();
        fields(schema.getType(References.ENTITY_TREE), tree, new ArrayList<>());
        tree.removeAll(common);
        TreeSet<String> player = new TreeSet<>();
        fields(schema.getType(References.PLAYER), player, null);
        StringBuilder json = new StringBuilder();
        json.append("{\n  \"game_version\": \"").append(SharedConstants.getCurrentVersion().name()).append("\",\n");
        json.append("  \"data_version\": ").append(version).append(",\n");
        json.append("  \"entity_tree\": ").append(list(tree)).append(",\n");
        json.append("  \"player\": ").append(list(player)).append(",\n");
        json.append("  \"kinds\": {");
        boolean firstKind = true;
        for (Map.Entry<String, String> e : KINDS.entrySet()) {
            json.append(firstKind ? "" : ", ");
            firstKind = false;
            json.append('"').append(e.getKey()).append("\": \"").append(e.getValue()).append('"');
        }
        json.append("},\n");
        json.append("  \"entities\": {");
        boolean first = true;
        for (Map.Entry<String, TreeSet<String>> e : entities.entrySet()) {
            json.append(first ? "\n" : ",\n");
            first = false;
            json.append("    \"").append(e.getKey()).append("\": ").append(list(e.getValue()));
        }
        json.append("\n  },\n");
        // The schemas each entity and block entity ID is in, as the keys it comes into them at and
        // the keys of the first schemas after without it: data is read in the schema of its own
        // version, and one whose ID that schema hasn't isn't read into the type.
        @SuppressWarnings("unchecked")
        Map<Integer, Schema> schemas = (Map<Integer, Schema>) privateField(DataFixers.getDataFixer(), "schemas");
        json.append("  \"known_entities\": ").append(spans(known(schemas, References.ENTITY))).append(",\n");
        json.append("  \"known_block_entities\": ").append(spans(known(schemas, References.BLOCK_ENTITY))).append("\n}\n");
        Files.writeString(Path.of(args[0]), json.toString(), StandardCharsets.UTF_8);
    }

    // Each ID of the choice on `ref`'s type, with the keys of the schemas it comes into and those
    // it leaves, in turn.
    private static Map<String, List<Integer>> known(Map<Integer, Schema> schemas, com.mojang.datafixers.DSL.TypeReference ref) {
        Map<String, List<Integer>> out = new TreeMap<>();
        TreeSet<String> before = new TreeSet<>();
        for (Map.Entry<Integer, Schema> e : new TreeMap<>(schemas).entrySet()) {
            TreeSet<String> now = new TreeSet<>();
            for (Object k : e.getValue().findChoiceType(ref).types().keySet()) {
                now.add((String) k);
            }
            for (String id : now) {
                if (!before.contains(id)) {
                    out.computeIfAbsent(id, x -> new ArrayList<>()).add(e.getKey());
                }
            }
            for (String id : before) {
                if (!now.contains(id)) {
                    out.get(id).add(e.getKey());
                }
            }
            before = now;
        }
        return out;
    }

    private static String spans(Map<String, List<Integer>> known) {
        StringBuilder out = new StringBuilder("{");
        boolean first = true;
        for (Map.Entry<String, List<Integer>> e : known.entrySet()) {
            out.append(first ? "\n" : ",\n");
            first = false;
            out.append("    \"").append(e.getKey()).append("\": ").append(e.getValue());
        }
        return out.append("\n  }").toString();
    }

    // The names of the fields at the top of `type`, through its products, sums, names, hooks and
    // recursion points, not into the fields' own types. A choice on a tag goes in `choices`, where
    // it's given, and fails otherwise.
    private static void fields(Type<?> type, TreeSet<String> names, List<TaggedChoice.TaggedChoiceType<?>> choices)
        throws ReflectiveOperationException {
        if (type instanceof Tag.TagType<?> tag) {
            names.add(tag.name());
            String kind = kindOf(tag.element());
            String was = KINDS.putIfAbsent(tag.name(), kind);
            if (was != null && !was.equals(kind)) {
                throw new IllegalStateException("`" + tag.name() + "` is a " + was + " in one type and a " + kind + " in another");
            }
        } else if (type instanceof Product.ProductType<?, ?> product) {
            fields(product.first(), names, choices);
            fields(product.second(), names, choices);
        } else if (type instanceof Sum.SumType<?, ?> sum) {
            fields(sum.first(), names, choices);
            fields(sum.second(), names, choices);
        } else if (type instanceof Named.NamedType<?> named) {
            fields(named.element(), names, choices);
        } else if (type instanceof Hook.HookType<?> hook) {
            fields((Type<?>) privateField(hook, "delegate"), names, choices);
        } else if (type instanceof RecursivePoint.RecursivePointType<?> point) {
            fields(point.unfold(), names, choices);
        } else if (type instanceof Check.CheckType<?> check) {
            // A recursive family unfolds to a check of each of its types against the index wanted:
            // only the one that matches reads anything.
            if (field(check, "index") == field(check, "expectedIndex")) {
                fields((Type<?>) privateField(check, "delegate"), names, choices);
            }
        } else if (type instanceof TaggedChoice.TaggedChoiceType<?> choice) {
            if (choices == null) {
                throw new IllegalStateException("a choice on a tag where none was wanted: " + choice.getName());
            }
            choices.add(choice);
        } else if (!(type instanceof EmptyPart) && !(type instanceof EmptyPartPassthrough)) {
            String shown = type.toString();
            throw new IllegalStateException(
                "a type the walk doesn't know: " + type.getClass().getName() + " " + shown.substring(0, Math.min(300, shown.length()))
            );
        }
    }

    // What a field's value has to be for the type to read it, as Calcite's fixes tell: `list` a
    // list, `items` a list of maps (items or entities), `entity` a map (an entity), `any` anything.
    private static String kindOf(Type<?> type) throws ReflectiveOperationException {
        if (type instanceof com.mojang.datafixers.types.templates.List.ListType<?> list) {
            String element = recursiveName(list.getElement());
            return element.equals("item_stack") || element.startsWith("entity") ? "items" : "list";
        }
        return recursiveName(type).startsWith("entity") ? "entity" : "any";
    }

    // The name of the recursive type `type` points at, such as `item_stack`, or "".
    private static String recursiveName(Type<?> type) throws ReflectiveOperationException {
        if (type instanceof RecursivePoint.RecursivePointType<?> point) {
            return recursiveName(point.unfold());
        } else if (type instanceof Sum.SumType<?, ?> sum) {
            String first = recursiveName(sum.first());
            return first.isEmpty() ? recursiveName(sum.second()) : first;
        } else if (type instanceof Check.CheckType<?> check) {
            if (field(check, "index") == field(check, "expectedIndex")) {
                return recursiveName((Type<?>) privateField(check, "delegate"));
            }
        } else if (type instanceof Named.NamedType<?> named) {
            return named.name();
        }
        return "";
    }

    private static Object privateField(Object owner, String name) throws ReflectiveOperationException {
        Field f = owner.getClass().getDeclaredField(name);
        f.setAccessible(true);
        return f.get(owner);
    }

    private static int field(Object owner, String name) throws ReflectiveOperationException {
        return (Integer) privateField(owner, name);
    }

    private static String list(TreeSet<String> names) {
        StringBuilder out = new StringBuilder("[");
        boolean first = true;
        for (String n : names) {
            if (!first) {
                out.append(", ");
            }
            first = false;
            out.append('"').append(n).append('"');
        }
        return out.append(']').toString();
    }
}
