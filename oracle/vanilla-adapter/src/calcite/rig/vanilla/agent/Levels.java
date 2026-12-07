package calcite.rig.vanilla.agent;

import java.lang.reflect.Field;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.gamerules.GameRules;
import net.minecraft.world.level.levelgen.RandomSupport;

/**
 * What the agent does as each {@code ServerLevel} is made (D311). It's loaded the first time a
 * level's constructor calls it, so the game classes it names are loaded by then.
 */
public final class Levels {
    // The game time from which each level's random is seeded again, or -1 for never, those of the
    // levels seeded again from times of their own, by their dimensions' names (CAL-167), and the
    // levels whose have been.
    private static long reseedAt = -1;
    private static final Map<String, Long> reseedIn = new HashMap<>();
    private static final Set<String> reseeded = new HashSet<>();
    // The random tick speed set as the first level's seeded again, or -1 for none (CAL-301).
    private static int ticksAfter = -1;
    // ChunkMap's level, which saveMillis reads the game time of.
    private static Field chunkLevel;
    // The IDs of the entities made off the server's thread, a chunk's generation's (CAL-558).
    private static final AtomicInteger OFF_THREAD = new AtomicInteger();

    private Levels() {
    }

    static void reseedAt(long time) {
        reseedAt = time;
    }

    static void reseedAt(String name, long time) {
        reseedIn.put(name, time);
    }

    static void ticksAfter(int speed) {
        ticksAfter = speed;
    }

    /**
     * Seeds {@code level}'s random with {@code mixStafford13(seed ^ name.hashCode())}, as
     * Calcite's {@code level-random-seed} seeds its own, puts it on the tape, and, for the
     * Overworld, the first level made, sets the entity counter back to 0, so the first entity is
     * 1 whatever came before in the process.
     */
    public static void made(ServerLevel level) {
        String name = level.dimension().identifier().toString();
        if (level.dimension() == Level.OVERWORLD) {
            counter().set(0);
            OFF_THREAD.set(0);
        }
        seed(level, name);
        Tape.watch(level.getRandom(), name, level::getGameTime);
    }

    /**
     * Seeds {@code level}'s random, and sets the value {@code getBlockRandomPos} steps, which
     * picks where random ticks and precipitation land, to the seed's low 32 bits, where vanilla
     * starts it from a random of the thread's own (D318).
     */
    private static void seed(ServerLevel level, String name) {
        long seed = RandomSupport.mixStafford13(Tape.seed() ^ name.hashCode());
        level.getRandom().setSeed(seed);
        try {
            Field f = Level.class.getDeclaredField("randValue");
            f.setAccessible(true);
            f.setInt(level, (int) seed);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("agent: Level has no randValue", e);
        }
    }

    /**
     * As {@code level}'s tick starts: the first time it's at the reseed time or later, its random
     * is seeded again as {@link #made} seeded it, with its {@code randValue}, so the two servers'
     * draws line up again from there, whatever each drew before (D316, D318).
     */
    public static void ticking(ServerLevel level) {
        Trace.ticketsOf(level);
        if (reseedAt < 0) {
            return;
        }
        String name = level.dimension().identifier().toString();
        if (level.getGameTime() < reseedIn.getOrDefault(name, reseedAt)) {
            return;
        }
        if (reseeded.add(name)) {
            seed(level, name);
            // Random ticks on from here, at the speed the rig wants, where they were off till
            // the randoms line up, as they'd change blocks at times that differ from run to run
            // (CAL-301); set once, by the first level seeded again, as the rule's the server's.
            if (ticksAfter >= 0 && level.getGameRules().get(GameRules.RANDOM_TICK_SPEED) != ticksAfter) {
                level.getGameRules().set(GameRules.RANDOM_TICK_SPEED, ticksAfter, level.getServer());
            }
        }
    }

    /**
     * The random a dragon fight's respawn builds a spike again with, which turns its new crystal,
     * where vanilla makes it unseeded, {@code RandomSource.create()} (CAL-167): seeded with
     * {@code mixStafford13(seed ^ time)}, {@code time} the level's game time, as Calcite's
     * {@code level-random-seed} seeds its own.
     */
    public static RandomSource pillars(Object level) {
        return RandomSource.create(RandomSupport.mixStafford13(Tape.seed() ^ ((ServerLevel) level).getGameTime()));
    }

    private static long raids;

    /**
     * The random a raid draws from, where vanilla makes it unseeded, {@code RandomSource.create()}
     * (CAL-167): the {@code n}th made since the server started seeded with
     * {@code mixStafford13(seed ^ n)}, as Calcite seeds its raids' with {@code level-random-seed}.
     */
    public static synchronized RandomSource raid() {
        raids++;
        return RandomSource.create(RandomSupport.mixStafford13(Tape.seed() ^ raids));
    }

    /**
     * The clock {@code ChunkMap} saves chunks by, where vanilla's is the wall clock's,
     * {@code Util.getMillis()} (CAL-261): the game time of the map's level, 50 a tick, so a
     * chunk's saved 200 ticks at the soonest after it last was, as Calcite's are in the rig.
     */
    public static long saveMillis(Object map) {
        try {
            if (chunkLevel == null) {
                Field f = map.getClass().getDeclaredField("level");
                f.setAccessible(true);
                chunkLevel = f;
            }
            return ((ServerLevel) chunkLevel.get(map)).getGameTime() * 50;
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("agent: ChunkMap has no level", e);
        }
    }

    /** The chunks each chunk map's eager save queue is to take as its next eager save starts (CAL-1292). */
    private static final Map<Object, it.unimi.dsi.fastutil.longs.LongLinkedOpenHashSet> EAGER_SOON = new java.util.IdentityHashMap<>();

    /**
     * {@code ChunkMap.setChunkUnsaved}'s {@code chunksToEagerlySave.add}: a chunk marked unsaved
     * that isn't in the queue waits beside it till the next eager save starts, {@link #eagerJoin},
     * so the chunks marked between two eager saves join the queue in a fixed order, not in the
     * order vanilla's worker threads happened to finish them (CAL-1292). Whether it's new.
     */
    public static boolean eagerSoon(it.unimi.dsi.fastutil.longs.LongSet queue, long pos) {
        synchronized (EAGER_SOON) {
            if (queue.contains(pos)) {
                return false;
            }
            return EAGER_SOON.computeIfAbsent(queue, q -> new it.unimi.dsi.fastutil.longs.LongLinkedOpenHashSet()).add(pos);
        }
    }

    /**
     * As {@code saveChunksEagerly} starts, the chunks marked unsaved since the last one join its
     * queue, {@code chunksToEagerlySave}, by their z, then their x, as Calcite's join it in the
     * rig (CAL-1292).
     */
    public static void eagerJoin(it.unimi.dsi.fastutil.longs.LongSet queue) {
        long[] soon;
        synchronized (EAGER_SOON) {
            it.unimi.dsi.fastutil.longs.LongLinkedOpenHashSet waiting = EAGER_SOON.remove(queue);
            if (waiting == null || waiting.isEmpty()) {
                return;
            }
            soon = waiting.toLongArray();
        }
        it.unimi.dsi.fastutil.longs.LongArrays.stableSort(soon, (a, b) -> {
            int z = Integer.compare(net.minecraft.world.level.ChunkPos.getZ(a), net.minecraft.world.level.ChunkPos.getZ(b));
            return z != 0 ? z : Integer.compare(net.minecraft.world.level.ChunkPos.getX(a), net.minecraft.world.level.ChunkPos.getX(b));
        });
        for (long pos : soon) {
            queue.add(pos);
        }
    }

    /**
     * Whether {@code level}'s {@code getNextEntityId} is asked off the server's thread, as a
     * worker generating a chunk makes an entity, {@code EndSpikeFeature.placeSpike}'s crystal or a
     * structure's or a spawn's mob, which its {@code ProtoChunk} keeps as a tag and drops
     * (CAL-558).
     */
    public static boolean offThread(Object level) {
        return !((ServerLevel) level).getServer().isSameThread();
    }

    /**
     * The ID of an entity made off the server's thread, from a count of its own, where vanilla's
     * comes from {@code ENTITY_COUNTER}, so the IDs the server's thread gives depend on how far
     * the workers had got, one off from run to run (CAL-558). Nothing but the count saw the ID:
     * the chunk keeps the entity as a tag, and it's made again with an ID of the server's thread
     * as the chunk comes to be full.
     */
    public static int offThreadId() {
        return OFF_THREAD.incrementAndGet();
    }

    private static AtomicInteger counter() {
        try {
            Field f = ServerLevel.class.getDeclaredField("ENTITY_COUNTER");
            f.setAccessible(true);
            return (AtomicInteger) f.get(null);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("agent: ServerLevel has no ENTITY_COUNTER", e);
        }
    }
}
