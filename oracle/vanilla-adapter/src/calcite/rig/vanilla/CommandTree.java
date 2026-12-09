package calcite.rig.vanilla;

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.tree.ArgumentCommandNode;
import com.mojang.brigadier.tree.CommandNode;
import com.mojang.brigadier.tree.LiteralCommandNode;
import com.mojang.brigadier.tree.RootCommandNode;
import io.netty.buffer.Unpooled;
import java.io.IOException;
import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;
import net.minecraft.SharedConstants;
import net.minecraft.commands.CommandBox;
import net.minecraft.commands.Commands;
import net.minecraft.commands.SuggestionBox;
import net.minecraft.commands.arguments.SerializableArgument;
import net.minecraft.commands.arguments.SerializableArgumentTypes;
import net.minecraft.commands.suggestions.CustomSuggestion;
import net.minecraft.commands.suggestions.SerializableCustomSuggestion;
import net.minecraft.commands.suggestions.SerializableSuggestionTypes;
import net.minecraft.commands.suggestions.SuggestLiteralString;
import net.minecraft.commands.suggestions.SuggestionContext;
import net.minecraft.core.RegistryAccess;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.server.Bootstrap;
import net.minecraft.server.permissions.LevelBasedPermissionSet;
import net.minecraft.server.permissions.PermissionLevel;
import net.minecraft.server.permissions.PermissionProviderCheck;
import net.minecraft.server.permissions.PermissionSetSupplier;

/**
 * Writes the dedicated server's command tree to the JSON file named by its argument, read by
 * oracle/datagen/calx_tables.calx for src/command/tree.calx. Run by
 * oracle/datagen/command_tree.calx (CAL-165).
 *
 * <p>The data generator's {@code commands.json} sorts each node's children by name, but the
 * {@code commands} packet numbers the nodes breadth first in the order they were registered,
 * which {@code CommandDispatcher} keeps, so this walks vanilla's own {@code SuggestionBox} as a
 * dedicated server builds it. Each node, in that walk's order from the root: its kind, its name,
 * its children by their places in the list, whether it's executable, the node it redirects to,
 * the lowest permission level whose source may use it, {@code canUse}, and for an argument, its
 * argument type's ID in {@code command_argument_type} and name, its properties as
 * {@code SerializableArgumentTypes.STREAM_CODEC} writes them after the type ID, in hex, and its
 * custom suggestion's ID in {@code command_suggestion_type}, name, and optional literal list.
 */
final class CommandTree {
    private CommandTree() {}

    @SuppressWarnings("unchecked")
    public static void main(String[] args) throws IOException, ReflectiveOperationException {
        if (args.length != 1) {
            throw new IllegalArgumentException("usage: CommandTree <out.json>");
        }
        SharedConstants.tryDetectVersion();
        Bootstrap.bootStrap();
        Commands commands = Commands.createVanilla(Commands.CommandSelection.DEDICATED, Commands.createValidationContext());
        SuggestionBox box = commands.suggestionBox();
        Field dispatcherField = CommandBox.class.getDeclaredField("dispatcher");
        dispatcherField.setAccessible(true);
        CommandDispatcher<SuggestionContext> dispatcher = (CommandDispatcher<SuggestionContext>) dispatcherField.get(box);
        RootCommandNode<SuggestionContext> root = dispatcher.getRoot();
        List<CommandNode<SuggestionContext>> nodes = new ArrayList<>();
        Map<CommandNode<SuggestionContext>, Integer> ids = new IdentityHashMap<>();
        walk(root, nodes, ids);
        List<PermissionSetSupplier> sources = new ArrayList<>();
        for (int level = 0; level <= 4; level++) {
            LevelBasedPermissionSet perms = LevelBasedPermissionSet.forLevel(PermissionLevel.byId(level));
            sources.add(() -> perms);
        }
        RegistryAccess builtIn = RegistryAccess.fromRegistryOfRegistries(BuiltInRegistries.REGISTRY);
        StringBuilder json = new StringBuilder();
        json.append("{\n  \"game_version\": \"").append(SharedConstants.getCurrentVersion().name()).append("\",\n");
        json.append("  \"suggestion_types\": [");
        for (int s = 0; s < BuiltInRegistries.COMMAND_SUGGESTION_TYPE.size(); s++) {
            if (s > 0) {
                json.append(", ");
            }
            json.append(quote(BuiltInRegistries.COMMAND_SUGGESTION_TYPE.getKey(
                    BuiltInRegistries.COMMAND_SUGGESTION_TYPE.byId(s)).toString()));
        }
        json.append("],\n  \"nodes\": [\n");
        for (int i = 0; i < nodes.size(); i++) {
            CommandNode<SuggestionContext> node = nodes.get(i);
            json.append("    {\"kind\": \"");
            if (node instanceof RootCommandNode) {
                json.append("root\"");
            } else if (node instanceof LiteralCommandNode<SuggestionContext> literal) {
                json.append("literal\", \"name\": ").append(quote(literal.getLiteral()));
            } else {
                json.append("argument\", \"name\": ").append(quote(node.getName()));
            }
            json.append(", \"children\": [");
            boolean first = true;
            for (CommandNode<SuggestionContext> child : node.getChildren()) {
                if (!first) {
                    json.append(", ");
                }
                first = false;
                json.append(ids.get(child));
            }
            json.append("], \"executable\": ").append(node.getCommand() != null);
            json.append(", \"redirect\": ").append(node.getRedirect() == null ? -1 : ids.get(node.getRedirect()));
            int level = 5;
            for (int l = 0; l <= 4; l++) {
                if (canUse(node, sources.get(l))) {
                    level = l;
                    break;
                }
            }
            json.append(", \"level\": ").append(level);
            if (node instanceof ArgumentCommandNode<SuggestionContext, ?> argument) {
                SerializableArgument<?> arg = SerializableArgument.unwrapOrThrow(argument.getType());
                SerializableArgument.Type<?> type = arg.type();
                int parserId = BuiltInRegistries.COMMAND_ARGUMENT_TYPE.getId(type);
                json.append(", \"parser\": ").append(parserId);
                json.append(", \"parser_name\": ").append(quote(BuiltInRegistries.COMMAND_ARGUMENT_TYPE.getKey(type).toString()));
                json.append(", \"properties\": ").append(quote(properties(arg, parserId, builtIn)));
                if (argument.getCustomSuggestions() != null) {
                    SerializableCustomSuggestion suggestion = CustomSuggestion.unwrapOrThrow(argument.getCustomSuggestions()).serializable();
                    SerializableCustomSuggestion.Type<?> sugType = suggestion.type();
                    int sugId = BuiltInRegistries.COMMAND_SUGGESTION_TYPE.getId(sugType);
                    json.append(", \"suggestion_type\": ").append(sugId);
                    json.append(", \"suggestions\": ").append(quote(BuiltInRegistries.COMMAND_SUGGESTION_TYPE.getKey(sugType).toString()));
                    if (suggestion instanceof SuggestLiteralString literal) {
                        json.append(", \"suggestion_literals\": [");
                        List<String> values = literal.values();
                        for (int v = 0; v < values.size(); v++) {
                            if (v > 0) {
                                json.append(", ");
                            }
                            json.append(quote(values.get(v)));
                        }
                        json.append("]");
                    } else {
                        verifyEmptySuggestionPayload(suggestion, sugId, builtIn);
                    }
                }
            }
            json.append("}").append(i + 1 < nodes.size() ? ",\n" : "\n");
        }
        json.append("  ]\n}\n");
        Files.writeString(Path.of(args[0]), json, StandardCharsets.UTF_8);
    }

    private static boolean canUse(CommandNode<SuggestionContext> node, PermissionSetSupplier source) {
        if (node instanceof RootCommandNode) {
            return true;
        }
        Predicate<SuggestionContext> req = node.getRequirement();
        if (req instanceof PermissionProviderCheck<?> check) {
            return check.test(source);
        }
        throw new IllegalStateException("unexpected requirement predicate on node " + node.getName() + ": " + req);
    }

    // Each node from `node` down, in the order brigadier keeps its children, numbered as it's
    // first come to.
    private static void walk(CommandNode<SuggestionContext> node, List<CommandNode<SuggestionContext>> nodes,
            Map<CommandNode<SuggestionContext>, Integer> ids) {
        if (ids.containsKey(node)) {
            return;
        }
        ids.put(node, nodes.size());
        nodes.add(node);
        for (CommandNode<SuggestionContext> child : node.getChildren()) {
            walk(child, nodes, ids);
        }
    }

    private static String properties(SerializableArgument<?> arg, int parserId, RegistryAccess builtIn) {
        RegistryFriendlyByteBuf buf = new RegistryFriendlyByteBuf(Unpooled.buffer(), builtIn);
        SerializableArgumentTypes.STREAM_CODEC.encode(buf, arg);
        int encodedId = buf.readVarInt();
        if (encodedId != parserId) {
            throw new IllegalStateException("encoded parser ID " + encodedId + " != registry ID " + parserId);
        }
        byte[] bytes = new byte[buf.readableBytes()];
        buf.readBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }

    private static void verifyEmptySuggestionPayload(SerializableCustomSuggestion suggestion, int sugId, RegistryAccess builtIn) {
        RegistryFriendlyByteBuf buf = new RegistryFriendlyByteBuf(Unpooled.buffer(), builtIn);
        SerializableSuggestionTypes.STREAM_CODEC.encode(buf, suggestion);
        int encodedId = buf.readVarInt();
        if (encodedId != sugId) {
            throw new IllegalStateException("encoded suggestion ID " + encodedId + " != registry ID " + sugId);
        }
        if (buf.readableBytes() != 0) {
            throw new IllegalStateException("custom suggestion " + suggestion + " wrote " + buf.readableBytes() + " unexpected payload bytes");
        }
    }

    private static String quote(String s) {
        StringBuilder out = new StringBuilder("\"");
        for (char c : s.toCharArray()) {
            if (c == '"' || c == '\\') {
                out.append('\\');
            }
            out.append(c);
        }
        return out.append('"').toString();
    }
}
