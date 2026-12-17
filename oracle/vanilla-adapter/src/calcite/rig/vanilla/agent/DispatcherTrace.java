package calcite.rig.vanilla.agent;

import java.io.IOException;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.lang.reflect.Field;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

public final class DispatcherTrace {
    private static final PrintWriter OUT = open();
    private static final ThreadLocal<Layer> LAYER = new ThreadLocal<>();
    private static final Map<String, ArrayDeque<Feature>> REPLAY = replay();
    private static final Map<Center, CompletableFuture<?>> WAITS = new HashMap<>();

    private record Layer(long center, String status, Object task) {}
    private record Center(String dimension, int x, int z) {}
    private record Feature(int x, int z, Center center) {}

    private DispatcherTrace() {}

    private static PrintWriter open() {
        String path = System.getProperty("calcite.dispatch.trace");
        if (path == null) return null;
        StringWriter buffer = new StringWriter(1 << 20);
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            try {
                Files.writeString(Path.of(path), buffer.toString());
            } catch (IOException e) {
                throw new IllegalStateException(e);
            }
        }));
        return new PrintWriter(buffer);
    }

    public static boolean enabled() {
        return OUT != null;
    }

    private static Map<String, ArrayDeque<Feature>> replay() {
        var result = new HashMap<String, ArrayDeque<Feature>>();
        String path = System.getProperty("calcite.dispatch.replay");
        if (path == null) return result;
        try {
            for (String line : Files.readAllLines(Path.of(path))) {
                if (line.isBlank()) continue;
                String[] f = line.split(" ");
                if (f.length != 7 || !f[1].equals("features") || !f[6].equals("minecraft:features")) {
                    throw new IllegalArgumentException(line);
                }
                var center = new Center(f[0], Integer.parseInt(f[4]), Integer.parseInt(f[5]));
                result.computeIfAbsent(f[0], key -> new ArrayDeque<>())
                        .add(new Feature(Integer.parseInt(f[2]), Integer.parseInt(f[3]), center));
            }
            return result;
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    private static Object field(Object owner, String name) throws ReflectiveOperationException {
        Field f = owner.getClass().getDeclaredField(name);
        f.setAccessible(true);
        return f.get(owner);
    }

    private static String dimension(Object level) throws ReflectiveOperationException {
        Object key = level.getClass().getMethod("dimension").invoke(level);
        return key.getClass().getMethod("identifier").invoke(key).toString();
    }

    public static synchronized CompletableFuture<?> featureWait(CompletableFuture<?> nativeWait, Object task) {
        if (nativeWait != null || REPLAY.isEmpty()) return nativeWait;
        try {
            var pos = field(task, "pos");
            int x = (int) pos.getClass().getMethod("x").invoke(pos);
            int z = (int) pos.getClass().getMethod("z").invoke(pos);
            if (!trace(x, z) || (boolean) field(task, "markedForCancellation")) return null;
            var status = field(task, "scheduledStatus");
            if (status == null || !status.getClass().getMethod("getName").invoke(status).equals("minecraft:terrain")) {
                return null;
            }
            var target = field(task, "targetStatus");
            if (status == target || !(boolean) field(task, "needsGeneration")) return null;
            var features = status.getClass().getField("FEATURES").get(null);
            var getRadius = task.getClass().getDeclaredMethod("getRadiusForLayer", status.getClass(), boolean.class);
            getRadius.setAccessible(true);
            int radius = (int) getRadius.invoke(task, features, true);
            String dim = dimension(field(field(task, "chunkMap"), "level"));
            var order = REPLAY.get(dim);
            if (order == null || order.isEmpty()) return null;
            var center = new Center(dim, x, z);
            if (order.getFirst().center().equals(center)) return null;
            for (var want : order) {
                if (Math.abs(want.x() - x) <= radius && Math.abs(want.z() - z) <= radius) {
                    return WAITS.computeIfAbsent(center, key -> new CompletableFuture<>());
                }
            }
            return null;
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }

    public static void layer(long center, String status, Object task) {
        if (trace((int) center, (int) (center >>> 32))) LAYER.set(new Layer(center, status, task));
    }

    public static synchronized void endLayer() {
        var layer = LAYER.get();
        LAYER.remove();
        if (layer == null || REPLAY.isEmpty() || !layer.status().equals("minecraft:features")) return;
        try {
            var dim = dimension(field(field(layer.task(), "chunkMap"), "level"));
            var order = REPLAY.get(dim);
            if (order == null) return;
            if (order.isEmpty()) {
                var release = new ArrayList<CompletableFuture<?>>();
                WAITS.entrySet().removeIf(entry -> {
                    if (!entry.getKey().dimension().equals(dim)) return false;
                    release.add(entry.getValue());
                    return true;
                });
                release.forEach(wait -> wait.complete(null));
            } else {
                var waiter = WAITS.remove(order.getFirst().center());
                if (waiter != null) waiter.complete(null);
            }
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }

    public static void enqueue(Object queue, String name, long key, int level) {
        log(queue, name, "enqueue", key, level, -1);
    }

    public static void resort(Object queue, String name, long key, int oldLevel, int newLevel) {
        log(queue, name, "reprioritize", key, oldLevel, newLevel);
    }

    public static void dequeue(Object tasks, Object queue, String name, int level) {
        if (tasks == null) return;
        try {
            Class<?> type = tasks.getClass();
            long key = (long) type.getMethod("chunkPos").invoke(tasks);
            int count = ((List<?>) type.getMethod("tasks").invoke(tasks)).size();
            log(queue, name, "dequeue", key, level, count);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }

    public static synchronized void features(Object context, long key) {
        int x = (int) key;
        int z = (int) (key >>> 32);
        if (!trace(x, z)) return;
        try {
            Object level = context.getClass().getMethod("level").invoke(context);
            String id = dimension(level);
            Layer layer = LAYER.get();
            String center = layer == null ? "unknown" :
                    (int) layer.center() + " " + (int) (layer.center() >>> 32) + " " + layer.status();
            OUT.println(id + " features " + x + " " + z + " " + center);
            if (!REPLAY.isEmpty()) {
                var order = REPLAY.get(id);
                var next = order == null ? null : order.pollFirst();
                var observed = layer == null ? null
                        : new Feature(x, z, new Center(id, (int) layer.center(), (int) (layer.center() >>> 32)));
                if (next == null || !next.equals(observed)) {
                    throw new IllegalStateException("replay wanted " + next + ", got " + observed);
                }
            }
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }

    private static synchronized void log(Object queue, String name, String operation, long key, int first, int second) {
        int x = (int) key;
        int z = (int) (key >>> 32);
        if (!trace(x, z)) return;
        OUT.println(name + " " + System.identityHashCode(queue) + " " + operation + " " + x + " " + z + " " + first + " " + second);
    }

    private static boolean trace(int x, int z) {
        return x >= 1008 && x <= 1040 && z >= -1040 && z <= -1008;
    }
}
