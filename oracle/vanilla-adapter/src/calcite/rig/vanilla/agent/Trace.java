package calcite.rig.vanilla.agent;

import java.io.BufferedWriter;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * The entity trace (CAL-159): with {@code trace=PATH}, each living entity's state as the level's
 * tick is done with it, a line each, so a mob's moves can be lined up with Calcite's, which
 * {@code --entity-trace} writes the same way, far finer than its packets show them:
 *
 * <pre>T ID x y z dx dy dz yRot xRot yHeadRot yBodyRot zza xxa speed onGround</pre>
 *
 * <p>with the game time, the entity's ID, its position and motion, its angles, its walk's input
 * and speed, each double and float as Java writes it, the shortest that reads back the same. A
 * player's is written as their own tick, {@code ServerPlayer.doTick}, is done, before
 * {@code tickPlayer} puts them back where their client has them, not as the level ticks them; its
 * body's turn and what they're told to walk as 0, which Calcite doesn't keep. It's loaded the
 * first time {@code ServerLevel.tickNonPassenger} or {@code doTick} calls it, so the game classes
 * it names are loaded by then.
 *
 * <p>With {@code controls} too, each line goes on with a mob's controls (CAL-180):
 *
 * <pre>moveX moveY moveZ moveSpeed moveWanted lookX lookY lookZ looking seed</pre>
 *
 * <p>its {@code MoveControl}'s wanted place and speed and whether it has one, {@code hasWanted},
 * and its {@code LookControl}'s wanted place and whether it's looking there,
 * {@code isLookingAtTarget}, and its own random's seed as it is now, so where a mob's draws part
 * shows (CAL-303); a living entity that isn't a mob, and a player, writes 0 and false for each.
 *
 * <p>With {@code controls}, {@code paths.txt} beside the trace gets a line each time a mob's
 * navigation's path is another than as its last tick was done, or it's moved on to another node of
 * it (CAL-403):
 *
 * <pre>T ID next tx,ty,tz x,y,z...</pre>
 *
 * <p>the game time, the mob's ID, the index of the node it's going to, the path's target and its
 * nodes in order, or {@code T ID none} where it has none.
 *
 * <p>With {@code controls}, {@code goals.txt} beside the trace gets a line each time a mob's
 * running goals, or whether it's in lava, aren't as its last tick left them (CAL-419):
 *
 * <pre>T ID inLava Goal,Goal...</pre>
 *
 * <p>the game time, the mob's ID, {@code isInLava}, and the simple class names of its goal
 * selector's running goals, in the selector's order, or {@code -} where none run.
 */
public final class Trace {
    private static final String NO_CONTROLS = " 0.0 0.0 0.0 0.0 false 0.0 0.0 0.0 false 0";

    private static Writer out;
    private static Writer paths;
    private static Writer goals;
    private static Writer tickets;
    private static Writer memories;
    private static boolean controls;
    /** Each mob's path as it was last written, by ID: its identity and its next node's index. */
    private static final java.util.Map<Integer, String> lastPaths = new java.util.HashMap<>();
    /** Each mob's goals as they were last written, by ID. */
    private static final java.util.Map<Integer, String> lastGoals = new java.util.HashMap<>();
    /** Each mob's memories as they were last written, by ID. */
    private static final java.util.Map<Integer, String> lastMemories = new java.util.HashMap<>();
    /** Each level's chunks' tickets as they were last written, by chunk. */
    private static final java.util.Map<String, java.util.Map<Long, String>> lastTickets = new java.util.HashMap<>();
    /** Each level's chunks' holders as they were last written, by chunk. */
    private static final java.util.Map<String, java.util.Map<Long, String>> lastHolders = new java.util.HashMap<>();

    private Trace() {
    }

    static void start(Path trace, boolean withControls) {
        if (trace == null) {
            return;
        }
        controls = withControls;
        try {
            out = new BufferedWriter(Files.newBufferedWriter(trace, StandardCharsets.UTF_8));
            if (withControls) {
                paths = new BufferedWriter(Files.newBufferedWriter(trace.resolveSibling("paths.txt"), StandardCharsets.UTF_8));
                goals = new BufferedWriter(Files.newBufferedWriter(trace.resolveSibling("goals.txt"), StandardCharsets.UTF_8));
                tickets = new BufferedWriter(Files.newBufferedWriter(trace.resolveSibling("tickets.txt"), StandardCharsets.UTF_8));
                memories = new BufferedWriter(Files.newBufferedWriter(trace.resolveSibling("memories.txt"), StandardCharsets.UTF_8));
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            synchronized (Trace.class) {
                try {
                    out.close();
                    if (paths != null) {
                        paths.close();
                    }
                    if (goals != null) {
                        goals.close();
                    }
                    if (tickets != null) {
                        tickets.close();
                    }
                    if (memories != null) {
                        memories.close();
                    }
                } catch (IOException ignored) {
                    // The JVM is going; there's nowhere left to say so.
                }
            }
        }, "rig trace"));
    }

    /**
     * As the level's tick starts, with controls: a line in {@code tickets.txt} for each chunk whose
     * tickets aren't as last written, {@code TIME DIM X,Z} then each ticket's type and level in
     * its list's order, {@code ;} between, or {@code -} where it has none left (CAL-350). The
     * tickets are the level's {@code TicketStorage}'s, found by reflection.
     */
    public static void ticketsOf(Object level) {
        if (tickets == null) {
            return;
        }
        var at = (net.minecraft.server.level.ServerLevel) level;
        java.util.Map<?, ?> all;
        try {
            Object storage = null;
            for (var f : at.getChunkSource().getClass().getDeclaredFields()) {
                if (f.getType().getSimpleName().equals("TicketStorage")) {
                    f.setAccessible(true);
                    storage = f.get(at.getChunkSource());
                }
            }
            if (storage == null) {
                return;
            }
            var f = storage.getClass().getDeclaredField("tickets");
            f.setAccessible(true);
            all = (java.util.Map<?, ?>) f.get(storage);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("rig trace: can't read the tickets", e);
        }
        String dim = at.dimension().identifier().toString();
        var last = lastTickets.computeIfAbsent(dim, k -> new java.util.HashMap<>());
        var now = new java.util.TreeMap<Long, String>();
        for (var entry : all.entrySet()) {
            StringBuilder held = new StringBuilder();
            for (Object t : (java.util.List<?>) entry.getValue()) {
                String s = t.toString();
                int open = s.indexOf('[');
                int close = s.indexOf(']');
                if (held.length() > 0) {
                    held.append(';');
                }
                held.append(open >= 0 && close > open ? s.substring(open + 1, close) : s);
            }
            now.put((Long) entry.getKey(), held.length() == 0 ? "-" : held.toString());
        }
        var gone = new java.util.TreeSet<Long>(last.keySet());
        gone.removeAll(now.keySet());
        for (Long k : gone) {
            now.put(k, "-");
        }
        StringBuilder lines = new StringBuilder();
        long time = at.getGameTime();
        for (var e : now.entrySet()) {
            long k = e.getKey();
            String was = last.getOrDefault(k, "-");
            if (!was.equals(e.getValue())) {
                lines.append(time).append(' ').append(dim).append(' ').append((int) k).append(',').append((int) (k >> 32))
                        .append(' ').append(e.getValue()).append('\n');
            }
            if (e.getValue().equals("-")) {
                last.remove(k);
            } else {
                last.put(k, e.getValue());
            }
        }
        holdersOf(at, dim, time, lines);
        if (lines.length() > 0) {
            synchronized (Trace.class) {
                try {
                    tickets.write(lines.toString());
                } catch (IOException ex) {
                    throw new UncheckedIOException(ex);
                }
            }
        }
    }

    /**
     * Each chunk's holder whose state isn't as last written, after the tickets' lines:
     * {@code TIME DIM X,Z holder use LEVEL TICKING}, one in {@code ChunkMap.updatingChunkMap},
     * {@code holder unloading LEVEL TICKING}, one in {@code pendingUnloads}, or {@code holder -},
     * none; {@code TICKING} its entity-ticking future, {@code Ready} done with the chunk,
     * {@code Waiting} not done, {@code Unloaded} done without it, as Calcite names them
     * (CAL-350).
     */
    private static void holdersOf(net.minecraft.server.level.ServerLevel at, String dim, long time, StringBuilder lines) {
        var map = at.getChunkSource().chunkMap;
        java.util.Map<?, ?> updating;
        java.util.Map<?, ?> pending;
        try {
            var u = map.getClass().getDeclaredField("updatingChunkMap");
            u.setAccessible(true);
            updating = (java.util.Map<?, ?>) u.get(map);
            var p = map.getClass().getDeclaredField("pendingUnloads");
            p.setAccessible(true);
            pending = (java.util.Map<?, ?>) p.get(map);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("rig trace: can't read the chunk holders", e);
        }
        var last = lastHolders.computeIfAbsent(dim, k -> new java.util.HashMap<>());
        var now = new java.util.TreeMap<Long, String>();
        for (var e : updating.entrySet()) {
            now.put((Long) e.getKey(), "use " + holderState((net.minecraft.server.level.ChunkHolder) e.getValue()));
        }
        for (var e : pending.entrySet()) {
            now.put((Long) e.getKey(), "unloading " + holderState((net.minecraft.server.level.ChunkHolder) e.getValue()));
        }
        var gone = new java.util.TreeSet<Long>(last.keySet());
        gone.removeAll(now.keySet());
        for (Long k : gone) {
            now.put(k, "-");
        }
        for (var e : now.entrySet()) {
            long k = e.getKey();
            if (!last.getOrDefault(k, "-").equals(e.getValue())) {
                lines.append(time).append(' ').append(dim).append(' ').append((int) k).append(',').append((int) (k >> 32))
                        .append(" holder ").append(e.getValue()).append('\n');
            }
            if (e.getValue().equals("-")) {
                last.remove(k);
            } else {
                last.put(k, e.getValue());
            }
        }
    }

    private static String holderState(net.minecraft.server.level.ChunkHolder holder) {
        var future = holder.getEntityTickingChunkFuture();
        String ticking;
        if (!future.isDone()) {
            ticking = "Waiting";
        } else {
            var result = future.getNow(null);
            ticking = result != null && result.isSuccess() ? "Ready" : "Unloaded";
        }
        return holder.getTicketLevel() + " " + ticking;
    }

    /**
     * The entity whose tick or ride the level's done with, before what rides it ticks: written if
     * it's living and not a player; a rider's without its path, its navigation its vehicle's
     * (CAL-419).
     */
    public static void ticked(Object level, Object entity) {
        if (out == null || !(entity instanceof net.minecraft.world.entity.LivingEntity e)
                || entity instanceof net.minecraft.server.level.ServerPlayer) {
            return;
        }
        var at = (net.minecraft.server.level.ServerLevel) level;
        var m = e.getDeltaMovement();
        String line = at.getGameTime() + " " + e.getId() + " " + e.getX() + " " + e.getY() + " " + e.getZ()
                + " " + m.x + " " + m.y + " " + m.z + " " + e.getYRot() + " " + e.getXRot() + " " + e.getYHeadRot()
                + " " + e.yBodyRot + " " + e.zza + " " + e.xxa + " " + e.getSpeed() + " " + e.onGround()
                + controlsOf(e) + "\n";
        write(line);
        if (controls && e instanceof net.minecraft.world.entity.Mob mob) {
            if (!mob.isPassenger()) {
                pathOf(at.getGameTime(), mob);
            }
            goalsOf(at.getGameTime(), mob);
            memoriesOf(at.getGameTime(), mob);
        }
    }

    /**
     * The mob's interaction, look and walk targets, written to {@code memories.txt} where they
     * aren't as last written (CAL-438): {@code with} the interaction target's ID, {@code look}
     * and {@code to} each an entity as {@code eID} or a place as its block, or {@code -}.
     */
    private static void memoriesOf(long time, net.minecraft.world.entity.Mob mob) {
        var brain = mob.getBrain();
        StringBuilder key = new StringBuilder();
        var interaction = net.minecraft.world.entity.ai.memory.MemoryModuleType.INTERACTION_TARGET;
        if (brain.hasMemoryValue(interaction)) {
            key.append(" with ").append(brain.getMemory(interaction).map(t -> String.valueOf(t.getId())).orElse("?"));
        }
        var look = net.minecraft.world.entity.ai.memory.MemoryModuleType.LOOK_TARGET;
        if (brain.hasMemoryValue(look)) {
            key.append(" look ").append(brain.getMemory(look).map(Trace::tracked).orElse("?"));
        }
        var walk = net.minecraft.world.entity.ai.memory.MemoryModuleType.WALK_TARGET;
        if (brain.hasMemoryValue(walk)) {
            key.append(" to ").append(brain.getMemory(walk).map(w -> tracked(w.getTarget())).orElse("?"));
        }
        var near = net.minecraft.world.entity.ai.memory.MemoryModuleType.NEAREST_LIVING_ENTITIES;
        if (brain.hasMemoryValue(near)) {
            StringBuilder ids = new StringBuilder();
            for (var e : brain.getMemory(near).orElse(java.util.List.of())) {
                ids.append(ids.length() == 0 ? "" : ",").append(e.getId());
            }
            key.append(" near ").append(ids.length() == 0 ? "none" : ids);
        }
        // Not what it sees: that's tested as it's first asked and kept, so asking here would
        // change the run.
        String line = key.length() == 0 ? " -" : key.toString();
        if (line.equals(lastMemories.get(mob.getId()))) {
            return;
        }
        lastMemories.put(mob.getId(), line);
        synchronized (Trace.class) {
            try {
                memories.write(time + " " + mob.getId() + line + "\n");
            } catch (IOException ex) {
                throw new UncheckedIOException(ex);
            }
        }
    }

    private static String tracked(net.minecraft.world.entity.ai.behavior.PositionTracker t) {
        if (t instanceof net.minecraft.world.entity.ai.behavior.EntityTracker e) {
            return "e" + e.getEntity().getId();
        }
        var p = t.currentBlockPosition();
        return p.getX() + "," + p.getY() + "," + p.getZ();
    }

    /** The brain's behaviors by priority, then activity, its {@code availableBehaviorsByPriority}. */
    @SuppressWarnings("unchecked")
    private static java.util.Map<Integer, java.util.Map<net.minecraft.world.entity.schedule.Activity, java.util.Set<net.minecraft.world.entity.ai.behavior.BehaviorControl<?>>>> behaviorsByPriority(net.minecraft.world.entity.ai.Brain<?> brain) {
        try {
            var f = net.minecraft.world.entity.ai.Brain.class.getDeclaredField("availableBehaviorsByPriority");
            f.setAccessible(true);
            return (java.util.Map<Integer, java.util.Map<net.minecraft.world.entity.schedule.Activity, java.util.Set<net.minecraft.world.entity.ai.behavior.BehaviorControl<?>>>>) f.get(brain);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("rig trace: can't read a brain's behaviors", e);
        }
    }

    /** The mob's running goals, written to {@code goals.txt} where they aren't as last written. */
    private static void goalsOf(long time, net.minecraft.world.entity.Mob mob) {
        StringBuilder names = new StringBuilder();
        for (var g : mob.getGoalSelector().getAvailableGoals()) {
            if (g.isRunning()) {
                if (names.length() > 0) {
                    names.append(',');
                }
                names.append(g.getGoal().getClass().getSimpleName());
            }
        }
        String key = mob.isInLava() + " " + (names.length() == 0 ? "-" : names.toString());
        var brain = mob.getBrain();
        // Each running behavior after its priority and activity, `5/idle`, in the order
        // `getRunningBehaviors` goes over them (CAL-293).
        StringBuilder behaviors = new StringBuilder();
        for (var byPriority : behaviorsByPriority(brain).entrySet()) {
            for (var byActivity : byPriority.getValue().entrySet()) {
                for (var b : byActivity.getValue()) {
                    if (b.getStatus() != net.minecraft.world.entity.ai.behavior.Behavior.Status.RUNNING) {
                        continue;
                    }
                    if (behaviors.length() > 0) {
                        behaviors.append(',');
                    }
                    behaviors.append(byPriority.getKey()).append('/').append(byActivity.getKey().getName()).append(' ').append(b.debugString());
                }
            }
        }
        if (behaviors.length() > 0) {
            key += " brain " + behaviors;
        }
        var interaction = net.minecraft.world.entity.ai.memory.MemoryModuleType.INTERACTION_TARGET;
        if (brain.hasMemoryValue(interaction)) {
            key += " with " + brain.getMemory(interaction).map(t -> String.valueOf(t.getId())).orElse("?");
        }
        var walk = net.minecraft.world.entity.ai.memory.MemoryModuleType.WALK_TARGET;
        if (brain.hasMemoryValue(walk)) {
            key += " to " + brain.getMemory(walk).map(w -> w.getTarget().currentBlockPosition().toShortString().replace(" ", "")).orElse("?");
        }
        if (key.equals(lastGoals.get(mob.getId()))) {
            return;
        }
        lastGoals.put(mob.getId(), key);
        synchronized (Trace.class) {
            try {
                goals.write(time + " " + mob.getId() + " " + key + "\n");
            } catch (IOException ex) {
                throw new UncheckedIOException(ex);
            }
        }
    }

    /** The mob's path, written to {@code paths.txt} where it isn't as it was last written. */
    private static void pathOf(long time, net.minecraft.world.entity.Mob mob) {
        var path = mob.getNavigation().getPath();
        String key = path == null ? "none" : System.identityHashCode(path) + ":" + path.getNextNodeIndex();
        if (key.equals(lastPaths.get(mob.getId()))) {
            return;
        }
        lastPaths.put(mob.getId(), key);
        StringBuilder b = new StringBuilder();
        b.append(time).append(' ').append(mob.getId()).append(' ');
        if (path == null) {
            b.append("none");
        } else {
            var target = path.getTarget();
            b.append(path.getNextNodeIndex()).append(' ').append(target.getX()).append(',').append(target.getY()).append(',').append(target.getZ());
            for (int i = 0; i < path.getNodeCount(); i++) {
                var node = path.getNode(i);
                b.append(' ').append(node.x).append(',').append(node.y).append(',').append(node.z);
            }
        }
        b.append('\n');
        synchronized (Trace.class) {
            try {
                paths.write(b.toString());
            } catch (IOException ex) {
                throw new UncheckedIOException(ex);
            }
        }
    }

    /** The mob's controls, as the line goes on with them, or nothing without {@code controls}. */
    private static String controlsOf(net.minecraft.world.entity.LivingEntity e) {
        if (!controls) {
            return "";
        }
        if (!(e instanceof net.minecraft.world.entity.Mob mob)) {
            return NO_CONTROLS;
        }
        var move = mob.getMoveControl();
        var look = mob.getLookControl();
        var wanted = look.getWantedPosition();
        double lx = wanted != null ? wanted.x : 0.0;
        double ly = wanted != null ? wanted.y : 0.0;
        double lz = wanted != null ? wanted.z : 0.0;
        return " " + move.getWantedX() + " " + move.getWantedY() + " " + move.getWantedZ() + " " + move.getSpeedModifier()
                + " " + move.hasWanted() + " " + lx + " " + ly + " " + lz
                + " " + look.isLookingAtTarget() + " " + seedOf(mob);
    }

    /** The seed of the mob's random as it is now, its {@code LegacyRandomSource}'s, or -1. */
    private static long seedOf(net.minecraft.world.entity.Mob mob) {
        Object random = mob.getRandom();
        try {
            var field = random.getClass().getDeclaredField("seed");
            field.setAccessible(true);
            Object value = field.get(random);
            if (value instanceof java.util.concurrent.atomic.AtomicLong seed) {
                return seed.get();
            }
            return value instanceof Long seed ? seed : -1L;
        } catch (ReflectiveOperationException e) {
            return -1L;
        }
    }

    /** The player whose own tick, {@code doTick}, is done. */
    public static void played(Object player) {
        if (out == null) {
            return;
        }
        var p = (net.minecraft.server.level.ServerPlayer) player;
        var m = p.getDeltaMovement();
        String line = p.level().getGameTime() + " " + p.getId() + " " + p.getX() + " " + p.getY() + " " + p.getZ()
                + " " + m.x + " " + m.y + " " + m.z + " " + p.getYRot() + " " + p.getXRot() + " " + p.getYHeadRot()
                + " 0.0 0.0 0.0 " + p.getSpeed() + " " + p.onGround() + (controls ? NO_CONTROLS : "") + "\n";
        write(line);
    }

    private static void write(String line) {
        synchronized (Trace.class) {
            try {
                out.write(line);
            } catch (IOException ex) {
                throw new UncheckedIOException(ex);
            }
        }
    }
}
