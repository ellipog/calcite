package calcite.rig.vanilla;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.mojang.serialization.DataResult;
import com.mojang.serialization.JsonOps;
import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import it.unimi.dsi.fastutil.objects.ObjectOpenHashSet;
import net.minecraft.IdentifierException;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.HolderSet;
import net.minecraft.core.QuartPos;
import net.minecraft.core.RegistryAccess;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.RegistryOps;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.level.WorldGenRegion;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.LevelHeightAccessor;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.biome.BiomeManager;
import net.minecraft.world.level.biome.BiomeSource;
import net.minecraft.world.level.biome.Climate;
import net.minecraft.world.level.chunk.CarvingMask;
import net.minecraft.world.level.chunk.ChunkAccess;
import net.minecraft.world.level.chunk.PalettedContainerFactory;
import net.minecraft.world.level.chunk.ProtoChunk;
import net.minecraft.world.level.chunk.UpgradeData;
import net.minecraft.world.level.chunk.status.ChunkStatus;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.levelgen.BelowZeroRetrogen;
import net.minecraft.world.level.levelgen.LegacyRandomSource;
import net.minecraft.world.level.levelgen.NoiseBasedChunkGenerator;
import net.minecraft.world.level.levelgen.NoiseChunk;
import net.minecraft.world.level.levelgen.NoiseGeneratorSettings;
import net.minecraft.world.level.levelgen.NoiseSettings;
import net.minecraft.world.level.levelgen.RandomState;
import net.minecraft.world.level.levelgen.RandomSupport;
import net.minecraft.world.level.levelgen.WorldGenerationContext;
import net.minecraft.world.level.levelgen.WorldgenRandom;
import net.minecraft.world.level.levelgen.blending.Blender;
import net.minecraft.world.level.levelgen.carver.WorldCarver;
import net.minecraft.world.level.levelgen.densityfunction.SamplerContext;
import net.minecraft.world.level.levelgen.material.rule.MaterialRule;

/**
 * `surface`: a chunk filled with a noise settings' terrain shape and then given its materials,
 * as {@code NoiseBasedChunkGenerator.buildTerrain} does before its carvers: {@code doFill}, then
 * {@code MaterialSystem.buildSurface} in the same {@code NoiseChunk}, with the noise settings'
 * material rule or one the case writes out, and the biomes of a biome source.
 *
 * <p>`carvers`: the same, then the carvers, which finish {@code buildTerrain}: the carvers of the
 * biomes of the chunks around, as {@code generateCarvers} finds them, or the ones the case writes
 * out in every chunk around, through a copy of its loop.
 *
 * <p>The chunk and the eight around it get their biomes as {@code createBiomes} gives them; the
 * biome manager reads them as a {@code WorldGenRegion} does, and the possible biomes are those in
 * their palettes, as {@code ChunkStatusTasks.buildTerrain} collects them.
 */
final class SurfaceProbe implements Probe {
    private static final long MAX_VALUES = 1L << 22;
    private static final Method GENERATE_CARVERS = TerrainProbe.method(
            "generateCarvers",
            ChunkAccess.class,
            Blender.class,
            NoiseChunk.class,
            RandomState.class,
            BiomeManager.class,
            WorldGenRegion.class,
            MaterialRule.class);
    private static final Method APPLY_CARVING_MASK = TerrainProbe.method(
            "applyCarvingMask",
            ChunkAccess.class,
            CarvingMask.class,
            RandomState.class,
            MaterialRule.class,
            WorldGenerationContext.class,
            NoiseChunk.class,
            Function.class,
            CarvingMask.Filter.class);

    /** Whether the carvers run after the surface: the `carvers` probe. */
    private final boolean carve;

    SurfaceProbe(boolean carve) {
        this.carve = carve;
    }

    @Override
    public String name() {
        return carve ? "carvers" : "surface";
    }

    @Override
    public int version() {
        return 1;
    }

    @Override
    public Result run(JsonObject input, List<byte[]> blobs) {
        // A parameter list's search remembers its last result per thread, so each case runs on
        // a thread of its own, from no last result.
        Result[] result = new Result[1];
        Throwable[] thrown = new Throwable[1];
        Thread thread = new Thread(() -> {
            try {
                result[0] = runCase(input, blobs);
            } catch (Throwable e) {
                thrown[0] = e;
            }
        }, name() + " case");
        thread.start();
        try {
            thread.join();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        }
        if (thrown[0] instanceof RuntimeException e) {
            throw e;
        }
        if (thrown[0] != null) {
            throw new IllegalStateException("the case threw", thrown[0]);
        }
        return result[0];
    }

    private Result runCase(JsonObject input, List<byte[]> blobs) {
        if (!blobs.isEmpty()) {
            throw new CaseError("`" + name() + "` takes no blobs");
        }
        String opName = carve ? "carve" : "surface";
        RegistryAccess.Frozen access = RegistriesProbe.access();
        RegistryOps<JsonElement> ops = access.createSerializationContext(JsonOps.INSTANCE);
        long seed = Args.int64(input, "seed");
        Identifier id;
        try {
            id = Identifier.parse(Args.string(input, "settings"));
        } catch (IdentifierException e) {
            throw new CaseError("`settings` must be an identifier");
        }
        Holder<NoiseGeneratorSettings> settings = access.lookupOrThrow(Registries.NOISE_SETTINGS)
                .get(ResourceKey.create(Registries.NOISE_SETTINGS, id))
                .orElseThrow(() -> new CaseError("no noise settings `" + id + "`"));
        JsonArray level = Args.array(input, "level");
        if (level.size() != 2) {
            throw new CaseError("`level` must be [min_y, height]");
        }
        int minY = Args.asInt(level.get(0), "`level`[0]");
        int height = Args.asInt(level.get(1), "`level`[1]");
        if (minY % 16 != 0 || height % 16 != 0 || height <= 0 || minY < -2032 || minY + height > 2032) {
            throw new CaseError("`level` must be whole sections within the world");
        }
        JsonArray opList = Args.array(input, "ops");
        List<int[]> steps = new ArrayList<>();
        long values = 0;
        for (int i = 0; i < opList.size(); i++) {
            String what = "`ops`[" + i + "]";
            if (!opList.get(i).isJsonArray() || opList.get(i).getAsJsonArray().isEmpty()) {
                throw new CaseError(what + " must be a non-empty array");
            }
            JsonArray op = opList.get(i).getAsJsonArray();
            String kind = Args.asString(op.get(0), what + "[0]");
            if (!kind.equals(opName)) {
                throw new CaseError(what + ": unknown op `" + kind + "`");
            }
            if (op.size() != 3) {
                throw new CaseError(what + " must have 3 elements");
            }
            int a = Args.asInt(op.get(1), what + "[1]");
            int b = Args.asInt(op.get(2), what + "[2]");
            values += 256L * height;
            steps.add(new int[] {a, b});
        }
        if (values > MAX_VALUES) {
            throw new CaseError("the ops give more than " + MAX_VALUES + " values");
        }
        // A source or rule that doesn't read is compared only as that: the codecs' messages are
        // their own.
        var parsedSource = BiomeSource.CODEC.parse(ops, Args.field(input, "source"));
        if (parsedSource.isError()) {
            return invalid("source");
        }
        BiomeSource source = parsedSource.getOrThrow();
        MaterialRule rule;
        if (input.has("rule")) {
            var parsedRule = MaterialRule.CODEC.parse(ops, input.get("rule"));
            if (parsedRule.isError()) {
                // Only to the log: what reads it tells why.
                System.err.println("surface: rule doesn't read: " + parsedRule.error().orElseThrow().message());
                return invalid("rule");
            }
            rule = parsedRule.getOrThrow();
        } else {
            rule = settings.value().materialRule().value();
        }
        HolderSet<WorldCarver> carvers = null;
        if (carve && input.has("carvers")) {
            DataResult<HolderSet<WorldCarver>> parsedCarvers;
            try {
                parsedCarvers = WorldCarver.LIST_CODEC.parse(ops, input.get("carvers"));
            } catch (IllegalArgumentException e) {
                // A weighted list whose weights add up past an int throws as it's read.
                System.err.println("carvers: the carvers don't read: " + e.getMessage());
                return invalid("carvers");
            }
            if (parsedCarvers.isError()) {
                System.err.println("carvers: the carvers don't read: " + parsedCarvers.error().orElseThrow().message());
                return invalid("carvers");
            }
            carvers = parsedCarvers.getOrThrow();
        }
        Retro retro = null;
        if (input.has("retrogen")) {
            if (!carve) {
                throw new CaseError("`retrogen` is only for `carvers`");
            }
            retro = Retro.read(Args.field(input, "retrogen"), minY, height);
        }
        NoiseBasedChunkGenerator generator = new NoiseBasedChunkGenerator(source, settings);
        LevelHeightAccessor heights = LevelHeightAccessor.create(minY, height);
        PalettedContainerFactory containers = PalettedContainerFactory.create(access);
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        DataOutputStream out = new DataOutputStream(bytes);
        try {
            RandomState state = RandomState.create(access.lookupOrThrow(Registries.NOISE), seed, settings.value());
            for (int[] op : steps) {
                surface(generator, settings.value(), state, source, seed, rule, carve, carvers, heights, containers, retro, op[0], op[1], out);
            }
        } catch (CaseError e) {
            throw e;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        } catch (RuntimeException e) {
            // Only to the log: where it threw.
            e.printStackTrace();
            return Result.rejected(e);
        }
        return Result.ok(new JsonObject(), bytes.toByteArray());
    }

    /**
     * A chunk saved before the world grew down, to be made again below zero as
     * {@code BelowZeroRetrogen} has it (CAL-74): what was saved of it, layers of one block across
     * the chunk and then single blocks, each block's default state, and its {@code
     * below_zero_retrogen}, with the columns whose bedrock was missing.
     */
    private record Retro(List<Object[]> blocks, BelowZeroRetrogen retrogen) {
        static Retro read(JsonElement value, int minY, int height) {
            if (!value.isJsonObject()) {
                throw new CaseError("`retrogen` must be an object");
            }
            JsonObject m = value.getAsJsonObject();
            List<Object[]> blocks = new ArrayList<>();
            JsonArray layers = Args.array(m, "layers");
            for (int i = 0; i < layers.size(); i++) {
                String what = "`retrogen.layers`[" + i + "]";
                JsonArray layer = layers.get(i).getAsJsonArray();
                if (layer.size() != 3) {
                    throw new CaseError(what + " must be [from_y, to_y, block]");
                }
                int from = Args.asInt(layer.get(0), what + "[0]");
                int to = Args.asInt(layer.get(1), what + "[1]");
                BlockState state = block(layer.get(2), what + "[2]");
                for (int y = from; y <= to; y++) {
                    within(y, minY, height, what);
                    for (int z = 0; z < 16; z++) {
                        for (int x = 0; x < 16; x++) {
                            blocks.add(new Object[] {x, y, z, state});
                        }
                    }
                }
            }
            JsonArray singles = Args.array(m, "blocks");
            for (int i = 0; i < singles.size(); i++) {
                String what = "`retrogen.blocks`[" + i + "]";
                JsonArray b = singles.get(i).getAsJsonArray();
                if (b.size() != 4) {
                    throw new CaseError(what + " must be [x, y, z, block]");
                }
                int x = Args.asInt(b.get(0), what + "[0]") & 15;
                int y = Args.asInt(b.get(1), what + "[1]");
                int z = Args.asInt(b.get(2), what + "[2]") & 15;
                within(y, minY, height, what);
                blocks.add(new Object[] {x, y, z, block(b.get(3), what + "[3]")});
            }
            long[] words = new long[4];
            JsonArray missing = Args.array(m, "missing_bedrock");
            for (int i = 0; i < missing.size(); i++) {
                String what = "`retrogen.missing_bedrock`[" + i + "]";
                JsonArray c = missing.get(i).getAsJsonArray();
                int bit = (Args.asInt(c.get(1), what + "[1]") & 15) * 16 + (Args.asInt(c.get(0), what + "[0]") & 15);
                words[bit / 64] |= 1L << (bit % 64);
            }
            JsonObject tag = new JsonObject();
            tag.addProperty("target_status", Args.string(m, "target_status"));
            JsonArray longs = new JsonArray();
            for (long w : java.util.BitSet.valueOf(words).toLongArray()) {
                longs.add(w);
            }
            tag.add("missing_bedrock", longs);
            var parsed = BelowZeroRetrogen.CODEC.parse(JsonOps.INSTANCE, tag);
            if (parsed.isError()) {
                throw new CaseError("`retrogen` doesn't read: " + parsed.error().orElseThrow().message());
            }
            return new Retro(blocks, parsed.getOrThrow());
        }

        private static void within(int y, int minY, int height, String what) {
            if (y < minY || y >= minY + height) {
                throw new CaseError(what + ": y must be inside the level");
            }
        }

        private static BlockState block(JsonElement item, String what) {
            Identifier name;
            try {
                name = Identifier.parse(Args.asString(item, what));
            } catch (IdentifierException e) {
                throw new CaseError(what + " must be a block's identifier");
            }
            return BuiltInRegistries.BLOCK.getOptional(name)
                    .orElseThrow(() -> new CaseError(what + ": no block `" + name + "`"))
                    .defaultBlockState();
        }
    }

    private static Result invalid(String what) {
        JsonObject invalid = new JsonObject();
        invalid.addProperty("invalid", what);
        return Result.ok(invalid);
    }

    /**
     * {@code buildTerrain}'s fill and surface of the chunk at {@code chunkX}, {@code chunkZ}, and
     * its carvers if {@code carve}: the biomes' or, if not null, {@code carvers}.
     */
    private static void surface(
            NoiseBasedChunkGenerator generator,
            NoiseGeneratorSettings settings,
            RandomState state,
            BiomeSource source,
            long seed,
            MaterialRule rule,
            boolean carve,
            HolderSet<WorldCarver> carvers,
            LevelHeightAccessor heights,
            PalettedContainerFactory containers,
            Retro retro,
            int chunkX,
            int chunkZ,
            DataOutputStream out) throws IOException {
        // The chunk and its neighbours, with their biomes, as createBiomes gives them.
        Map<Long, ProtoChunk> chunks = new HashMap<>();
        ProtoChunk center = null;
        for (int dz = -1; dz <= 1; dz++) {
            for (int dx = -1; dx <= 1; dx++) {
                ChunkPos pos = new ChunkPos(chunkX + dx, chunkZ + dz);
                ProtoChunk chunk = new ProtoChunk(pos, UpgradeData.EMPTY, heights, containers, null);
                Climate.Sampler climate = state.createClimateSampler(SamplerContext.builder().enableCaches().build());
                chunk.fillBiomesFromNoise(source.createResolverForChunk(
                        climate,
                        QuartPos.fromBlock(pos.getMinBlockX()),
                        QuartPos.fromBlock(chunk.getMinY()),
                        QuartPos.fromBlock(pos.getMinBlockZ()),
                        QuartPos.fromBlock(16),
                        QuartPos.fromBlock(chunk.getHeight()),
                        QuartPos.fromBlock(16)));
                // Done with createBiomes, as the chunks around one at NOISE are.
                chunk.setPersistedStatus(ChunkStatus.BIOMES);
                chunks.put(pos.pack(), chunk);
                if (dx == 0 && dz == 0) {
                    center = chunk;
                }
            }
        }
        if (retro != null) {
            // What was saved of it, as SerializableChunkData.read puts it in its sections, with
            // its `_WG` heightmaps as the blocks leave them, then its below_zero_retrogen.
            for (Object[] b : retro.blocks()) {
                center.setBlockState(new BlockPos(chunkX * 16 + (int) b[0], (int) b[1], chunkZ * 16 + (int) b[2]), (BlockState) b[3], 0);
            }
            center.setBelowZeroRetrogen(retro.retrogen());
        }
        Set<Holder<Biome>> possibleBiomes = new ObjectOpenHashSet<>();
        for (int dz = -1; dz <= 1; dz++) {
            for (int dx = -1; dx <= 1; dx++) {
                chunks.get(ChunkPos.pack(chunkX + dx, chunkZ + dz)).collectBiomesInPalette(possibleBiomes);
            }
        }
        // As a WorldGenRegion reads biomes, from its chunks: the zoom only reaches a quart past
        // the chunk, so never past its neighbours.
        BiomeManager biomes = new BiomeManager((quartX, quartY, quartZ) -> {
            ProtoChunk chunk = chunks.get(ChunkPos.pack(QuartPos.toSection(quartX), QuartPos.toSection(quartZ)));
            if (chunk == null) {
                throw new IllegalStateException("a biome outside the chunk's neighbours");
            }
            return chunk.getNoiseBiome(quartX, quartY, quartZ);
        }, BiomeManager.obfuscateSeed(seed));
        NoiseSettings noise = settings.noiseSettings().clampToHeightAccessor(center.getHeightAccessorForGeneration());
        if (noise.height() > 0) {
            try (NoiseChunk noiseChunk = TerrainProbe.noiseChunk(generator, settings, state, center, noise)) {
                TerrainProbe.doFill(generator, noiseChunk, center);
                WorldGenerationContext context = new WorldGenerationContext(generator, center.getHeightAccessorForGeneration());
                state.surfaceSystem().buildSurface(state, biomes, context, center, noiseChunk, rule, possibleBiomes);
                if (carve && carvers == null) {
                    TerrainProbe.invoke(GENERATE_CARVERS, generator, center, Blender.empty(), noiseChunk, state, biomes, null, rule);
                } else if (carve) {
                    carveWith(generator, carvers, center, noiseChunk, state, biomes, rule);
                }
            }
        }
        if (retro != null) {
            // As ChunkStatusTasks.buildTerrain finishes one made again below zero.
            BelowZeroRetrogen.replaceOldBedrock(center);
            if (retro.retrogen().hasBedrockHoles()) {
                retro.retrogen().applyBedrockMask(center);
            }
        }
        TerrainProbe.write(center, out);
    }

    /**
     * {@code generateCarvers}' loop, with {@code carvers} in every chunk around in place of its
     * biome's, then its {@code applyCarvingMask}.
     */
    private static void carveWith(
            NoiseBasedChunkGenerator generator,
            HolderSet<WorldCarver> carvers,
            ProtoChunk chunk,
            NoiseChunk noiseChunk,
            RandomState state,
            BiomeManager biomes,
            MaterialRule rule) {
        WorldgenRandom random = new WorldgenRandom(new LegacyRandomSource(RandomSupport.generateUniqueSeed()));
        ChunkPos pos = chunk.getPos();
        WorldGenerationContext context = new WorldGenerationContext(generator, chunk.getHeightAccessorForGeneration());
        int protectedBlocksOnTop = chunk.isUpgrading() ? 0 : 7;
        int maxY = context.getMinGenY() + context.getGenDepth() - 1 - protectedBlocksOnTop;
        CarvingMask mask = new CarvingMask(context.getMinGenY() + 1, maxY);
        for (int dx = -8; dx <= 8; dx++) {
            for (int dz = -8; dz <= 8; dz++) {
                ChunkPos sourcePos = new ChunkPos(pos.x() + dx, pos.z() + dz);
                int index = 0;
                for (Holder<WorldCarver> holder : carvers) {
                    WorldCarver carver = holder.value();
                    random.setLargeFeatureSeed(state.seed() + index, sourcePos.x(), sourcePos.z());
                    if (carver.isStartChunk(random)) {
                        carver.carve(context, random, chunk.getPos(), sourcePos, mask);
                    }
                    index++;
                }
            }
        }
        if (!mask.isEmpty()) {
            BiomeManager correct = biomes.withDifferentSource(generator.getBiomeSource().createUncachedResolver(state));
            Function<BlockPos, Holder<Biome>> getter = correct::getBiome;
            TerrainProbe.invoke(APPLY_CARVING_MASK, generator, chunk, mask, state, rule, context, noiseChunk, getter, null);
        }
    }
}
