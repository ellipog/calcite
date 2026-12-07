package calcite.rig.vanilla.agent;

import it.unimi.dsi.fastutil.longs.Long2IntMap;
import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executor;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ChunkHolder;
import net.minecraft.server.level.ChunkMap;
import net.minecraft.server.level.GenerationChunkHolder;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.StaticCache2D;
import net.minecraft.util.thread.BlockableEventLoop;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.chunk.ChunkAccess;
import net.minecraft.world.level.chunk.status.WorldGenContext;

/**
 * The order a generated chunk's full step runs on the server's thread, {@code ChunkStatusTasks.full},
 * where its generation's entities are made and given their IDs, {@code postLoadProtoChunk}
 * (CAL-1313). Vanilla's workers hand each chunk's full step to the server's thread as they finish
 * it, and which finishes first changes from run to run: the order its holders' generation is
 * queued in follows {@code DistanceManager.chunksToUpdateFutures}' identity hashes, and its
 * steps' work on the shared background workers finishes as it will, so a new world's structure
 * mobs were numbered in another order each run. Here a full step handed over while the server's
 * thread isn't blocked waits beside the queue, and once the rest of the levels' chunk work has
 * settled before the next tick, {@link #release}, they're queued by their level's place among the
 * server's levels, their holder's ticket level, the level their player tickets are queued at,
 * their z, then their x, as Calcite makes a level's chunks full ({@code nearer}). None waits
 * while the server's thread is blocked waiting for something, a {@code managedBlock} but its
 * wait for the next tick, {@link #blockingCounted}: those held are queued then, in that order,
 * and the rest as they come, so nothing the thread waits for is held from it.
 */
public final class Fulls {
    // A full step held, with what it's queued by: its level, its level's holders, its chunk.
    private record Held(Executor main, ServerLevel level, StaticCache2D<GenerationChunkHolder> holders, ChunkPos pos, Runnable command) {
    }

    // The full steps held, and how many waits block the server's thread, each event loop's
    // managedBlocks but the server's wait for the next tick: none is held while any does.
    private static final List<Held> HELD = new ArrayList<>();
    private static final Map<Object, Integer> BLOCKING = new IdentityHashMap<>();
    private static int blocked = 0;

    private static Field blockingCount;
    private static Field waitingForNextTick;
    private static Field distanceManager;
    private static Field playerTickets;
    private static Field queueLevels;

    private Fulls() {
    }

    /**
     * The executor {@code ChunkStatusTasks.full} runs the chunk {@code chunk}'s full step with, its
     * {@code context}'s main-thread executor, {@code main}: one that holds the step where the
     * server's thread isn't blocked, and hands it on where it is.
     */
    @SuppressWarnings("unchecked")
    public static Executor gate(Executor main, Object context, Object holders, Object chunk) {
        ServerLevel level = ((WorldGenContext) context).level();
        ChunkPos pos = ((ChunkAccess) chunk).getPos();
        StaticCache2D<GenerationChunkHolder> cache = (StaticCache2D<GenerationChunkHolder>) holders;
        return command -> {
            synchronized (HELD) {
                if (blocked == 0) {
                    HELD.add(new Held(main, level, cache, pos, command));
                    return;
                }
            }
            main.execute(command);
        };
    }

    /**
     * As an event loop's {@code managedBlock} counts its waits, {@code blockingCount}, going in and
     * coming out: the server's wait for the next tick, {@code waitingForNextTick}, isn't one that
     * blocks. Where the server's thread now blocks, those held are queued at once, in order.
     */
    public static void blockingCounted(Object loop) {
        int count;
        try {
            if (blockingCount == null) {
                blockingCount = field(BlockableEventLoop.class, "blockingCount");
                waitingForNextTick = field(MinecraftServer.class, "waitingForNextTick");
            }
            count = blockingCount.getInt(loop);
            if (count > 0 && loop instanceof MinecraftServer && waitingForNextTick.getBoolean(loop)) {
                count--;
            }
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("agent: reading a loop's managedBlock count", e);
        }
        List<Held> out = null;
        synchronized (HELD) {
            int was = BLOCKING.getOrDefault(loop, 0);
            blocked += count - was;
            if (count == 0) {
                BLOCKING.remove(loop);
            } else {
                BLOCKING.put(loop, count);
            }
            if (blocked > 0 && !HELD.isEmpty()) {
                out = new ArrayList<>(HELD);
                HELD.clear();
            }
        }
        if (out != null) {
            queue(out);
        }
    }

    /** Whether any full step is held. */
    public static boolean holding() {
        synchronized (HELD) {
            return !HELD.isEmpty();
        }
    }

    /**
     * As the levels' chunk work has settled before the next tick (CAL-541): the full steps held
     * are queued on their levels' main-thread executors, in order. Whether any were.
     */
    public static boolean release() {
        List<Held> out;
        synchronized (HELD) {
            if (HELD.isEmpty()) {
                return false;
            }
            out = new ArrayList<>(HELD);
            HELD.clear();
        }
        queue(out);
        return true;
    }

    // Queues the full steps `out` on their main-thread executors by their level's place among the
    // server's levels, their holder's ticket level, the level their player tickets are queued at,
    // their z, then their x, each read now.
    private static void queue(List<Held> out) {
        Map<Object, Integer> places = new IdentityHashMap<>();
        List<long[]> keys = new ArrayList<>();
        for (int i = 0; i < out.size(); i++) {
            Held h = out.get(i);
            int place = places.computeIfAbsent(h.level(), Fulls::place);
            GenerationChunkHolder holder = h.holders().get(h.pos().x(), h.pos().z());
            int ticket = holder instanceof ChunkHolder c ? c.getTicketLevel() : Integer.MAX_VALUE;
            keys.add(new long[] {place, ticket, queued(h.level(), h.pos()), h.pos().z(), h.pos().x(), i});
        }
        keys.sort(Comparator.<long[]>comparingLong(k -> k[0]).thenComparingLong(k -> k[1]).thenComparingLong(k -> k[2])
                .thenComparingLong(k -> k[3]).thenComparingLong(k -> k[4]).thenComparingLong(k -> k[5]));
        for (long[] k : keys) {
            Held h = out.get((int) k[5]);
            h.main().execute(h.command());
        }
    }

    // The level's place among the server's levels, as they're made.
    private static int place(Object level) {
        int i = 0;
        for (ServerLevel l : ((ServerLevel) level).getServer().getAllLevels()) {
            if (l == level) {
                return i;
            }
            i++;
        }
        return i;
    }

    // The level the chunk at `pos`'s player tickets are queued at, the player ticket tracker's
    // queueLevels, its default where it has none.
    private static int queued(ServerLevel level, ChunkPos pos) {
        try {
            ChunkMap map = level.getChunkSource().chunkMap;
            if (distanceManager == null) {
                distanceManager = field(ChunkMap.class, "distanceManager");
            }
            Object manager = distanceManager.get(map);
            if (playerTickets == null) {
                playerTickets = field(net.minecraft.server.level.DistanceManager.class, "playerTicketManager");
            }
            Object tracker = playerTickets.get(manager);
            if (queueLevels == null) {
                queueLevels = field(tracker.getClass(), "queueLevels");
            }
            return ((Long2IntMap) queueLevels.get(tracker)).get(pos.pack());
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("agent: reading a chunk's player ticket queue level", e);
        }
    }

    private static Field field(Class<?> owner, String name) throws NoSuchFieldException {
        Field f = owner.getDeclaredField(name);
        f.setAccessible(true);
        return f;
    }
}
