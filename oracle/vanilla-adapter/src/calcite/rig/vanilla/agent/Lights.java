package calcite.rig.vanilla.agent;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import java.util.concurrent.locks.LockSupport;

/**
 * The rig's vanilla lights a burst of tasks where its light thread would on an idle machine
 * (CAL-546). {@code ThreadedLevelLightEngine.addTask} hands its dispatcher each task, and the
 * dispatcher, on the light thread, runs the engine there and then once it holds 1,000,
 * {@code runUpdate}, reading the chunks' blocks as they are then. The server's thread goes on
 * setting blocks meanwhile, so what that run saw, and so which sections it told the players on
 * the edge of their view of, went by how far the server's thread had got: a dragon's respawn
 * takes a pillar down and builds it again in one tick, and its fire's light reached the chunk
 * beside it in a run some times and not others. Calcite runs as the task that makes it 1,000 is
 * handed.
 *
 * <p>So {@code addTask} hands its engine to {@link #handed} as it returns, which counts the tasks
 * it's been handed. {@code runUpdate} hands it to {@link #running} as it starts, which notes how
 * many it takes, and to {@link #ran} as it returns, which counts them run. Where the server's
 * thread has handed what makes 1,000 not yet run, it waits till the engine's dispatcher and light
 * thread have nothing left to do, so the run, if one's due, has read the blocks as the task left
 * them; then it counts again from the tasks the engine holds, as the dispatcher lets go of a
 * chunk's tasks where its chunk goes. Other threads only count. A wait stops after a second, with
 * a line on stderr the first time.
 *
 * <p>With {@code lighttrace=PATH}, it writes to PATH a line for each run as it starts,
 * {@code TIME LEVEL run HANDED HELD TAKEN BY THREAD}: the level's game time, its dimension, the
 * tasks the engine's been handed so far, those it holds, those the run takes, and what started
 * it, {@code batch} where the dispatcher had 1,000, {@code scheduled} where the server's
 * {@code tryScheduleUpdate} did; and a line for each chunk light step as it's asked for,
 * {@code TIME LEVEL initializeLight|lightChunk X Z LIGHTED HANDED THREAD}, so where a chunk's
 * light is made among the runs can be read off (CAL-546). A chunk there is any {@code ChunkAccess}:
 * a saved one's {@code ImposterProtoChunk}, a new one's {@code ProtoChunk}. Where the trace can't
 * read what it writes, it ends with a {@code trace stopped} line, and the server goes on.
 */
public final class Lights {
    private static final int BATCH = 1000;
    private static final long CAP_NANOS = 1_000_000_000L;
    private static final long PARK_NANOS = 20_000L;
    private static final String SERVER_THREAD = "Server thread";
    // Each engine: the tasks it's been handed, those it's run, and those the run going takes.
    private static final Map<Object, long[]> counts = new IdentityHashMap<>();
    private static Field tasks;
    private static Field dispatcherOf;
    private static Field executorOf;
    private static Field innerOf;
    private static Field statusOf;
    private static Method hasWork;
    private static Method executorHasWork;
    private static boolean capped;
    private static volatile java.io.PrintWriter trace;
    private static Field chunkMapOf;
    private static Field levelOf;
    private static Method gameTime;
    private static Method dimension;
    private static Method posOf;
    private static Method xOf;
    private static Method zOf;

    private static Method contextEngine;
    private static Method setEngine;
    private static Method fillSources;
    private static volatile Method updateSources;

    private Lights() {
    }

    /**
     * As the INITIALIZE_LIGHT step of {@code chunk} fills its sky light sources, with the
     * {@code WorldGenContext} it's given (CAL-546). A neighbour's FEATURES step can set blocks in
     * the chunk meanwhile, a spike's or the obsidian platform's: vanilla's {@code ProtoChunk} tells
     * light of a block only once its status is INITIALIZE_LIGHT, which it is once the light thread
     * has run the step's tasks, so a block set after the sources were filled and before that was
     * lit as air, and its chunk sent so, whichever thread got there first. Here the chunk is
     * handed its light engine first, which {@link #started} counts as the step having started,
     * and the sources are filled holding the chunk, as {@link #update} holds it: a block set
     * from now on is told to light and to the sources, as one set once the step's done.
     */
    public static void initializing(Object chunk, Object context) {
        try {
            findStepMethods(chunk, context);
            setEngine.invoke(chunk, contextEngine.invoke(context));
            synchronized (chunk) {
                fillSources.invoke(chunk);
            }
        } catch (java.lang.reflect.InvocationTargetException e) {
            throw rethrown(e);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("agent: ChunkStatusTasks.initializeLight isn't as the agent knows it", e);
        }
    }

    // The methods initializing calls, found the first time on whichever worker thread gets there.
    private static synchronized void findStepMethods(Object chunk, Object context) throws ReflectiveOperationException {
        if (fillSources != null) {
            return;
        }
        contextEngine = context.getClass().getMethod("lightEngine");
        Class<?> proto = superclass(chunk.getClass(), "net.minecraft.world.level.chunk.ProtoChunk");
        setEngine = proto.getMethod("setLightEngine",
                Class.forName("net.minecraft.world.level.lighting.LevelLightEngine", false, proto.getClassLoader()));
        fillSources = superclass(chunk.getClass(), "net.minecraft.world.level.chunk.ChunkAccess").getMethod("initializeLightSources");
    }

    // What the game's method threw, as it threw it.
    private static RuntimeException rethrown(java.lang.reflect.InvocationTargetException e) {
        Throwable cause = e.getCause();
        if (cause instanceof RuntimeException r) {
            return r;
        }
        if (cause instanceof Error err) {
            throw err;
        }
        return new IllegalStateException(cause);
    }

    /**
     * Whether {@code ProtoChunk.setBlockState} tells light: {@code after}, its status is
     * INITIALIZE_LIGHT or later, or it has its light engine {@code engine}, as
     * {@link #initializing} hands it as the step starts (CAL-546).
     */
    public static boolean started(boolean after, Object engine) {
        return after || engine != null;
    }

    /**
     * {@code sources.update(chunk, x, y, z)}, holding the chunk, so it doesn't run while
     * {@link #initializing} fills them (CAL-546).
     */
    public static boolean update(Object sources, Object chunk, int x, int y, int z) {
        try {
            if (updateSources == null) {
                updateSources = sources.getClass().getMethod("update",
                        Class.forName("net.minecraft.world.level.BlockGetter", false, sources.getClass().getClassLoader()),
                        int.class, int.class, int.class);
            }
            synchronized (chunk) {
                return (Boolean) updateSources.invoke(sources, chunk, x, y, z);
            }
        } catch (java.lang.reflect.InvocationTargetException e) {
            throw rethrown(e);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("agent: ChunkSkyLightSources.update isn't as the agent knows it", e);
        }
    }

    private static Class<?> superclass(Class<?> c, String name) {
        Class<?> at = c;
        while (at != null && !at.getName().equals(name)) {
            at = at.getSuperclass();
        }
        if (at == null) {
            throw new IllegalStateException("agent: " + c.getName() + " isn't a " + name);
        }
        return at;
    }

    /** Writes the light trace to {@code path}, from now till the JVM ends. */
    static void traceTo(java.nio.file.Path path) {
        java.io.PrintWriter out;
        try {
            out = new java.io.PrintWriter(java.nio.file.Files.newBufferedWriter(path));
        } catch (java.io.IOException e) {
            throw new IllegalStateException("agent: can't write the light trace to " + path, e);
        }
        trace = out;
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            synchronized (counts) {
                out.flush();
            }
        }));
    }

    /**
     * As {@code engine}'s asked for {@code step}, {@code initializeLight} or {@code lightChunk}, of
     * {@code chunk}, {@code lighted} if it was saved lit.
     */
    public static void stepping(Object engine, Object chunk, boolean lighted, String step) {
        if (trace == null) {
            return;
        }
        try {
            Object level = level(engine);
            // From ChunkAccess, as the chunk's a LevelChunk, a ProtoChunk or an ImposterProtoChunk.
            if (posOf == null) {
                posOf = chunkAccess(chunk.getClass()).getMethod("getPos");
            }
            Object pos = posOf.invoke(chunk);
            if (xOf == null) {
                xOf = pos.getClass().getMethod("x");
                zOf = pos.getClass().getMethod("z");
            }
            synchronized (counts) {
                if (trace == null) {
                    return;
                }
                long[] c = counts.computeIfAbsent(engine, k -> new long[3]);
                trace.println(gameTime.invoke(level) + " " + dimension.invoke(level) + " " + step + " " + xOf.invoke(pos) + " "
                        + zOf.invoke(pos) + " " + lighted + " " + c[0] + " " + Thread.currentThread().getName());
            }
        } catch (ReflectiveOperationException | RuntimeException e) {
            stopTrace("a chunk light step isn't as the agent knows it", e);
        }
    }

    // The trace stops where it can't read what it writes, saying why in it and on stderr; the
    // server goes on, as the trace only watches.
    private static void stopTrace(String why, Throwable e) {
        synchronized (counts) {
            if (trace == null) {
                return;
            }
            trace.println("trace stopped: " + why + ": " + e);
            trace.flush();
            trace = null;
        }
        System.err.println("agent: the light trace stopped: " + why + ": " + e);
    }

    // The level `engine` lights, finding the methods the trace reads it with the first time.
    private static Object level(Object engine) throws ReflectiveOperationException {
        if (chunkMapOf == null) {
            chunkMapOf = field(engine.getClass(), "chunkMap");
        }
        Object map = chunkMapOf.get(engine);
        if (levelOf == null) {
            levelOf = field(map.getClass(), "level");
        }
        Object level = levelOf.get(map);
        if (gameTime == null) {
            gameTime = level.getClass().getMethod("getGameTime");
            dimension = level.getClass().getMethod("dimension");
        }
        return level;
    }

    // What started the run going on this thread: the dispatcher's 1,000th task, or the server's
    // tryScheduleUpdate.
    private static String startedBy() {
        return StackWalker.getInstance().walk(frames -> frames
                .map(StackWalker.StackFrame::getMethodName)
                .filter(n -> n.startsWith("lambda$addTask") || n.startsWith("lambda$tryScheduleUpdate"))
                .findFirst()
                .map(n -> n.startsWith("lambda$addTask") ? "batch" : "scheduled")
                .orElse("other"));
    }

    /** As {@code engine}'s been handed a task. */
    public static void handed(Object engine) {
        long[] c;
        synchronized (counts) {
            c = counts.computeIfAbsent(engine, k -> new long[3]);
            c[0]++;
            if (c[0] - c[1] < BATCH || !SERVER_THREAD.equals(Thread.currentThread().getName())) {
                return;
            }
        }
        try {
            long until = System.nanoTime() + CAP_NANOS;
            while (busy(engine)) {
                if (System.nanoTime() >= until) {
                    if (!capped) {
                        capped = true;
                        System.err.println("agent: the light thread didn't finish its batch of " + BATCH + " tasks in "
                                + CAP_NANOS / 1_000_000L + " ms (CAL-546)");
                    }
                    break;
                }
                LockSupport.parkNanos(PARK_NANOS);
            }
            int held = ((List<?>) tasks(engine).get(engine)).size();
            synchronized (counts) {
                c[1] = c[0] - held;
                c[2] = 0;
            }
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("agent: ThreadedLevelLightEngine isn't as the agent knows it", e);
        }
    }

    /** As {@code engine}'s run starts: it takes the first 1,000 of its tasks, or all if fewer. */
    public static void running(Object engine) {
        int size;
        try {
            size = ((List<?>) tasks(engine).get(engine)).size();
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("agent: ThreadedLevelLightEngine has no lightTasks", e);
        }
        Object level = null;
        if (trace != null) {
            try {
                level = level(engine);
            } catch (ReflectiveOperationException | RuntimeException e) {
                stopTrace("ThreadedLevelLightEngine's level isn't as the agent knows it", e);
            }
        }
        String failed = null;
        Throwable why = null;
        synchronized (counts) {
            long[] c = counts.computeIfAbsent(engine, k -> new long[3]);
            c[2] = Math.min(size, BATCH);
            if (level != null && trace != null) {
                try {
                    trace.println(gameTime.invoke(level) + " " + dimension.invoke(level) + " run " + c[0] + " " + size + " " + c[2] + " "
                            + startedBy() + " " + Thread.currentThread().getName());
                } catch (ReflectiveOperationException | RuntimeException e) {
                    failed = "ServerLevel isn't as the agent knows it";
                    why = e;
                }
            }
        }
        if (failed != null) {
            stopTrace(failed, why);
        }
    }

    /** As {@code engine}'s run returns: the tasks it took are run. */
    public static void ran(Object engine) {
        synchronized (counts) {
            long[] c = counts.computeIfAbsent(engine, k -> new long[3]);
            c[1] += c[2];
            c[2] = 0;
        }
    }

    private static Field tasks(Object engine) throws ReflectiveOperationException {
        if (tasks == null) {
            tasks = field(engine.getClass(), "lightTasks");
        }
        return tasks;
    }

    // Whether the engine's dispatcher or its light thread has anything to do or is doing it.
    private static boolean busy(Object engine) throws ReflectiveOperationException {
        if (dispatcherOf == null) {
            dispatcherOf = field(engine.getClass(), "taskDispatcher");
            executorOf = field(engine.getClass(), "consecutiveExecutor");
        }
        Object dispatcher = dispatcherOf.get(engine);
        Object light = executorOf.get(engine);
        if (hasWork == null) {
            hasWork = dispatcher.getClass().getMethod("hasWork");
            innerOf = field(dispatcher.getClass(), "dispatcher");
        }
        Object inner = innerOf.get(dispatcher);
        if ((Boolean) hasWork.invoke(dispatcher) || executing(inner) || executing(light)) {
            return true;
        }
        if (executorHasWork == null) {
            executorHasWork = consecutive(light.getClass()).getMethod("hasWork");
        }
        return (Boolean) executorHasWork.invoke(light);
    }

    // Whether the consecutive executor `executor` is running a task; one closed isn't.
    private static boolean executing(Object executor) throws ReflectiveOperationException {
        if (statusOf == null) {
            statusOf = field(consecutive(executor.getClass()), "status");
        }
        Object status = ((AtomicReference<?>) statusOf.get(executor)).get();
        return ((Enum<?>) status).name().equals("RUNNING");
    }

    private static Class<?> consecutive(Class<?> c) {
        Class<?> at = c;
        while (at != null && !at.getName().equals("net.minecraft.util.thread.AbstractConsecutiveExecutor")) {
            at = at.getSuperclass();
        }
        if (at == null) {
            throw new IllegalStateException("agent: " + c.getName() + " isn't a consecutive executor");
        }
        return at;
    }

    private static Class<?> chunkAccess(Class<?> c) {
        Class<?> at = c;
        while (at != null && !at.getName().equals("net.minecraft.world.level.chunk.ChunkAccess")) {
            at = at.getSuperclass();
        }
        if (at == null) {
            throw new IllegalStateException("agent: " + c.getName() + " isn't a ChunkAccess");
        }
        return at;
    }

    private static Field field(Class<?> owner, String name) throws NoSuchFieldException {
        Field f = owner.getDeclaredField(name);
        f.setAccessible(true);
        return f;
    }
}
