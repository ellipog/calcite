package calcite.rig.vanilla;

import com.google.gson.JsonArray;
import com.google.gson.JsonNull;
import com.google.gson.JsonObject;
import com.mojang.brigadier.ParseResults;
import com.mojang.brigadier.context.CommandContextBuilder;
import com.mojang.brigadier.context.ContextChain;
import com.mojang.brigadier.context.ParsedArgument;
import com.mojang.brigadier.context.ParsedCommandNode;
import com.mojang.brigadier.context.StringRange;
import com.mojang.brigadier.exceptions.CommandSyntaxException;
import java.lang.reflect.Field;
import java.util.List;
import java.util.Map;
import net.minecraft.commands.Commands;
import net.minecraft.commands.ParseBox;
import net.minecraft.commands.ParseContext;
import net.minecraft.commands.arguments.ValidationWrapper;
import net.minecraft.core.HolderLookup;
import net.minecraft.data.registries.VanillaRegistries;
import net.minecraft.nbt.NbtOps;
import net.minecraft.nbt.Tag;
import net.minecraft.network.chat.ComponentSerialization;
import net.minecraft.network.chat.ComponentUtils;
import net.minecraft.server.permissions.LevelBasedPermissionSet;
import net.minecraft.server.permissions.PermissionLevel;
import net.minecraft.world.flag.FeatureFlags;

/**
 * `command_parse`: a command read as a dedicated server's {@code ParseBox.parse} reads it,
 * for a source of a permission level, and the error {@code Commands.finishParsing} fails it with
 * (CAL-367).
 */
final class CommandParseProbe implements Probe {
    private static final Field PARSE_RESULTS = parseResultsField();
    private HolderLookup.Provider registries;
    private ParseBox parseBox;

    private static Field parseResultsField() {
        try {
            Field f = ParseBox.Result.class.getDeclaredField("parseResults");
            f.setAccessible(true);
            return f;
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }

    @Override
    public String name() {
        return "command_parse";
    }

    @Override
    public int version() {
        return 1;
    }

    @Override
    @SuppressWarnings("unchecked")
    public Result run(JsonObject input, List<byte[]> blobs) throws Exception {
        if (parseBox == null) {
            registries = VanillaRegistries.createWorldLookup();
            parseBox = Commands.createVanilla(Commands.CommandSelection.DEDICATED, Commands.createValidationContext()).parseBox();
        }
        String text = Args.string(input, "input");
        int level = Args.asInt(Args.field(input, "level"), "level");
        if (level < 0 || level > 4) {
            throw new CaseError("`level` must be 0 to 4");
        }
        ParseContext context = new ParseContext.Simple(
                LevelBasedPermissionSet.forLevel(PermissionLevel.byId(level)),
                registries,
                FeatureFlags.REGISTRY.allFlags(),
                ValidationWrapper.Provider.IMMEDIATE);
        ParseBox.Result parsed = parseBox.parse(text, context);
        ParseResults<ParseContext> parse = (ParseResults<ParseContext>) PARSE_RESULTS.get(parsed);

        JsonArray contexts = new JsonArray();
        for (CommandContextBuilder<ParseContext> c = parse.getContext(); c != null; c = c.getChild()) {
            JsonObject ctx = new JsonObject();
            JsonArray nodes = new JsonArray();
            for (ParsedCommandNode<ParseContext> node : c.getNodes()) {
                nodes.add(read(node.getNode().getName(), node.getRange()));
            }
            JsonArray arguments = new JsonArray();
            for (Map.Entry<String, ParsedArgument<ParseContext, ?>> argument : c.getArguments().entrySet()) {
                arguments.add(read(argument.getKey(), argument.getValue().getRange()));
            }
            ctx.add("nodes", nodes);
            ctx.add("arguments", arguments);
            ctx.addProperty("command", c.getCommand() != null);
            contexts.add(ctx);
        }
        JsonObject output = new JsonObject();
        output.add("contexts", contexts);
        output.addProperty("cursor", parse.getReader().getCursor());

        // As `Commands.finishParsing` fails it: `validateParseResults`, then a last context with
        // no command, `ContextChain.tryFlatten`.
        CommandSyntaxException error = Commands.getParseException(parse);
        if (error == null && ContextChain.tryFlatten(parse.getContext().build(text)).isEmpty()) {
            error = CommandSyntaxException.BUILT_IN_EXCEPTIONS.dispatcherUnknownCommand().createWithContext(parse.getReader());
        }
        if (error == null) {
            output.add("error", JsonNull.INSTANCE);
            return Result.ok(output);
        }
        JsonObject failed = new JsonObject();
        failed.addProperty("cursor", error.getCursor());
        output.add("error", failed);
        Tag message = ComponentSerialization.CODEC
                .encodeStart(registries.createSerializationContext(NbtOps.INSTANCE), ComponentUtils.fromMessage(error.getRawMessage()))
                .getOrThrow();
        return Result.ok(output, NbtProbe.binary(message));
    }

    private static JsonArray read(String name, StringRange range) {
        JsonArray out = new JsonArray();
        out.add(name);
        out.add(range.getStart());
        out.add(range.getEnd());
        return out;
    }
}
