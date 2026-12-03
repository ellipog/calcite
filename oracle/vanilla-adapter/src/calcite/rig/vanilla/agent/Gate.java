package calcite.rig.vanilla.agent;

import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.util.IdentityHashMap;
import java.util.Iterator;
import java.util.Map;
import net.minecraft.network.protocol.common.ServerboundCustomPayloadPacket;
import net.minecraft.network.protocol.game.ClientboundChunkBatchFinishedPacket;
import net.minecraft.network.protocol.game.ClientboundSetTimePacket;
import net.minecraft.resources.Identifier;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.network.ServerGamePacketListenerImpl;
import net.minecraft.util.thread.BlockableEventLoop;

/**
 * The rig's tick gate (CAL-539), with {@code gate}: the next tick doesn't start till each player's
 * client has said it's read every {@code ClientboundSetTimePacket} and
 * {@code ClientboundChunkBatchFinishedPacket} it was sent, so what the rig's bot sends on reading
 * one, a step the server's clock times or its answer to a chunk batch, is in when that tick's
 * {@code processPacketsAndTick} starts, however late the bot's machine let it send. So a player's
 * next chunk batch goes on the tick after the last, as {@code rig-gate} Calcite's does (CAL-501).
 *
 * <p>The bot says so with a custom payload whose channel is {@code calcite:ack/N}, N the number of
 * them it's read in play, sent after what it sent on reading them; vanilla reads such a payload
 * as a {@code DiscardedPayload} with that channel and does nothing with it. Its connection's
 * thread hands it to {@link #payload} as it's read, in order with what came before it.
 * {@code ServerCommonPacketListenerImpl.send} hands each packet it's sent to {@link #sent}, which
 * counts the time packets and batches' ends each play listener's sent. As
 * {@code waitUntilNextTick} returns, {@link #await} waits, running the server's tasks as its wait
 * for the tick does, a command among
 * them, till every player still connected has said it's read as many as it was sent; then it runs
 * the tasks that have come, a command that came with the last ack among them, as Calcite runs all
 * that's come before each tick. Nothing vanilla does with a packet changes: only when its next
 * tick starts. A client that says nothing for 10 seconds is let go, with a line on stderr.
 *
 * <p>It's loaded when {@code premain} turns it on, after the transformer is in place.
 */
public final class Gate {
    private static final String CHANNEL = "ack/";
    private static final long GIVE_UP_NANOS = 10_000_000_000L;
    private static volatile boolean on;
    // Each play listener sent a time packet or a batch's end, by itself: how many it's been sent,
    // then how many its client's said it's read.
    private static final Map<Object, long[]> told = new IdentityHashMap<>();
    private static Method runAllTasks;

    private Gate() {
    }

    static void start() {
        on = true;
    }

    /** As a listener's sent {@code packet}: a time packet or a batch's end to a player counts. */
    public static void sent(Object listener, Object packet) {
        boolean counted = packet instanceof ClientboundSetTimePacket
            || packet instanceof ClientboundChunkBatchFinishedPacket;
        if (!on || !counted || !(listener instanceof ServerGamePacketListenerImpl)) {
            return;
        }
        synchronized (told) {
            told.computeIfAbsent(listener, k -> new long[2])[0]++;
        }
    }

    /** As a player's listener reads a custom payload: {@code calcite:ack/N} says it's read N. */
    public static void payload(Object listener, Object packet) {
        if (!on || !(listener instanceof ServerGamePacketListenerImpl) || !(packet instanceof ServerboundCustomPayloadPacket p)) {
            return;
        }
        long read = acked(p.payload().type().id());
        if (read < 0) {
            return;
        }
        synchronized (told) {
            long[] counts = told.computeIfAbsent(listener, k -> new long[2]);
            counts[1] = Math.max(counts[1], read);
        }
    }

    /** The N of a channel {@code calcite:ack/N}, or -1 for any other. */
    static long acked(Identifier id) {
        return acked(id.getNamespace(), id.getPath());
    }

    static long acked(String namespace, String path) {
        if (!"calcite".equals(namespace) || !path.startsWith(CHANNEL)) {
            return -1;
        }
        try {
            long n = Long.parseLong(path.substring(CHANNEL.length()));
            return n < 0 ? -1 : n;
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    // Whether every player still connected has said it's read every time packet and batch's end
    // it was sent. One that's gone is forgotten.
    private static boolean open() {
        synchronized (told) {
            boolean open = true;
            Iterator<Map.Entry<Object, long[]>> it = told.entrySet().iterator();
            while (it.hasNext()) {
                Map.Entry<Object, long[]> e = it.next();
                if (!((ServerGamePacketListenerImpl) e.getKey()).isAcceptingMessages()) {
                    it.remove();
                } else if (e.getValue()[1] < e.getValue()[0]) {
                    open = false;
                }
            }
            return open;
        }
    }

    // Lets every player's client off what it hasn't said it's read, naming them.
    private static String forgive() {
        StringBuilder who = new StringBuilder();
        synchronized (told) {
            for (Map.Entry<Object, long[]> e : told.entrySet()) {
                long[] counts = e.getValue();
                if (counts[1] < counts[0]) {
                    who.append(' ').append(((ServerGamePacketListenerImpl) e.getKey()).getPlayer().getScoreboardName())
                            .append(" (").append(counts[1]).append(" of ").append(counts[0]).append(')');
                    counts[1] = counts[0];
                }
            }
        }
        return who.toString();
    }

    /**
     * As {@code waitUntilNextTick} returns, with players on: waits, running the server's tasks,
     * till the gate's open, then runs the tasks that came by then, those that came with the last
     * ack among them, as Calcite runs all that's come before each tick, where the wait for the
     * tick polls only every 100 microseconds.
     */
    public static void await(Object server) {
        if (!on) {
            return;
        }
        MinecraftServer s = (MinecraftServer) server;
        if (!open()) {
            long from = System.nanoTime();
            s.managedBlock(() -> open() || System.nanoTime() - from >= GIVE_UP_NANOS);
            long took = (System.nanoTime() - from) / 1_000_000L;
            if (!open()) {
                System.err.println("agent: no ack in " + took + " ms from" + forgive() + "; the tick goes on");
            } else {
                System.err.println("agent: the gate held the tick " + took + " ms for its players' acks");
            }
        }
        synchronized (told) {
            if (told.isEmpty()) {
                return;
            }
        }
        try {
            if (runAllTasks == null) {
                Method m = BlockableEventLoop.class.getDeclaredMethod("runAllTasks");
                m.setAccessible(true);
                runAllTasks = m;
            }
            runAllTasks.invoke(s);
        } catch (InvocationTargetException e) {
            if (e.getCause() instanceof RuntimeException r) {
                throw r;
            }
            if (e.getCause() instanceof Error r) {
                throw r;
            }
            throw new IllegalStateException("agent: the server's tasks failed", e.getCause());
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("agent: can't run the server's tasks", e);
        }
    }
}
