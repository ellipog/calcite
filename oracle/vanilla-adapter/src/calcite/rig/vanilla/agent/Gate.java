package calcite.rig.vanilla.agent;

import java.lang.reflect.Field;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Queue;
import java.util.Set;
import net.minecraft.network.Connection;
import net.minecraft.network.PacketListener;
import net.minecraft.network.PacketProcessor;
import net.minecraft.network.protocol.common.ClientboundCustomPayloadPacket;
import net.minecraft.network.protocol.common.ServerboundCustomPayloadPacket;
import net.minecraft.network.protocol.common.ServerboundResourcePackPacket;
import net.minecraft.network.protocol.common.custom.DiscardedPayload;
import net.minecraft.network.protocol.configuration.ServerboundFinishConfigurationPacket;
import net.minecraft.network.protocol.configuration.ServerboundSelectKnownPacks;
import net.minecraft.network.protocol.game.ClientboundChunkBatchFinishedPacket;
import net.minecraft.network.protocol.game.ClientboundSetTimePacket;
import net.minecraft.resources.Identifier;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.network.ServerCommonPacketListenerImpl;
import net.minecraft.server.network.ServerConfigurationPacketListenerImpl;
import net.minecraft.server.network.ServerConnectionListener;
import net.minecraft.server.network.ServerGamePacketListenerImpl;
import net.minecraft.server.network.ServerHandshakePacketListenerImpl;
import net.minecraft.server.network.ServerLoginPacketListenerImpl;
import net.minecraft.server.network.config.PrepareSpawnTask;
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
 * <p>The next tick waits too while a connection not yet in play owes the server an answer
 * (CAL-1268): one whose handshake hasn't come, a login waiting for the client's hello, its key or
 * its acknowledgement of the profile, {@code HELLO}, {@code KEY} and {@code PROTOCOL_SWITCHING},
 * and a configuration whose task waits for the client, every one but {@code PrepareSpawnTask},
 * till its answer's read: the known packs, the end of configuration or a resource pack's last
 * word, which {@code ensureRunningOnSameThread} queues on the {@code PacketProcessor} for the next
 * tick's start. So each step of a join lands a fixed number of ticks after the connection opened,
 * however fast the server's ticks run, as {@code rig-gate} has Calcite's. A connection that owes
 * for 10 seconds, as the rig's lurkers do, is let go for good.
 *
 * <p>Before the bot opens a connection, it says the player's name on {@code calcite:expect/NAME},
 * on its own connection, before its next ack, and the next tick waits till a connection's hello
 * has carried that name (CAL-1345). Netty accepts a connection on the event loop that listens and
 * puts it in {@code pendingConnections} on the one it's given, while the ack is read on the bot's
 * own connection's loop, so on a busy machine the ack could come first, and the gate opened
 * before the connection was there to owe anything. A name that doesn't come in 10 seconds is no
 * longer waited for.
 *
 * <p>With {@code unpaced} too (CAL-1229), the next tick starts as soon as the gate opens, not on
 * the server's clock: as each tick ends, {@link #ticked} sends every player a custom payload on
 * {@code calcite:tick}, which counts as a time packet does, and {@link #cut} has
 * {@code waitUntilNextTick} wait no longer, as a server behind its clock doesn't. The bot runs its
 * own tick on each, so it sends in each of the server's ticks what a client sends in one,
 * however fast the server ticks; a game client would ignore it. The server's tasks run between
 * ticks as before: {@code runAllTasks} as the wait starts, then the gate's and {@code settled}'s
 * polls. What they send a player after the tick's end, a command's answer among it, a teleport
 * the bot answers at once, would race the next tick to the bot, where on its clock the server
 * waited the rest of the tick's time for its answer; so {@link #synced} sends each player sent
 * anything since its last such payload another, on {@code calcite:sync}, which counts the same,
 * and the next tick waits for the bot to have read that too, and answered what came before it.
 *
 * <p>It's loaded when {@code premain} turns it on, after the transformer is in place.
 */
public final class Gate {
    private static final String CHANNEL = "ack/";
    // The channel's path the bot says it's opening a connection for a player on, before the
    // player's name in lowercase (CAL-1345).
    private static final String EXPECT = "expect/";
    private static final long GIVE_UP_NANOS = 10_000_000_000L;
    // A tick's time at 20 a second, the shortest wait for the acks told with `unpaced` (CAL-1229).
    private static final long TICK_MILLIS = 50L;
    // The channel each tick's end is told on with `unpaced` (CAL-1229).
    private static final Identifier TICK = Identifier.fromNamespaceAndPath("calcite", "tick");
    // The channel what's sent between ticks is followed on with `unpaced` (CAL-1229).
    private static final Identifier SYNC = Identifier.fromNamespaceAndPath("calcite", "sync");
    // How many times at most the wait for the next tick follows what's sent between ticks.
    private static final int SYNC_ROUNDS = 100;
    // With `unpaced`, when a criterion obtained at game time 0 is, 2026-01-01 00:00:00 UTC, as
    // Calcite's `rig-unpaced` has it (CAL-1229).
    static final long OBTAINED_EPOCH = 1_767_225_600_000L;
    private static volatile boolean on;
    private static volatile boolean unpaced;
    // The server, once its first tick's done, whose game time `obtained` goes by with `unpaced`.
    private static volatile MinecraftServer server;
    // Whether the last wait for the next tick was cut short, so the next tick's time is from when
    // it starts (CAL-1229).
    private static boolean cutting;
    private static Field emptyTicks;
    private static Method pauseWhenEmptySeconds;
    // Each play listener sent a time packet or a batch's end, by itself: how many it's been sent,
    // then how many its client's said it's read.
    private static final Map<Object, long[]> told = new IdentityHashMap<>();
    // With `unpaced`, each play listener sent anything since the last tick's end or sync it was
    // sent, held by `told`'s lock (CAL-1229).
    private static final Set<Object> unsynced = Collections.newSetFromMap(new IdentityHashMap<>());
    // Each connection let go after it owed an answer for GIVE_UP_NANOS, by itself, which the
    // ticks no longer wait for, held by `told`'s lock (CAL-1268).
    private static final Set<Connection> forgiven = Collections.newSetFromMap(new IdentityHashMap<>());
    // Each name, in lowercase, the bot's said it's opening a connection for, that no connection's
    // hello has carried yet, held by `told`'s lock (CAL-1345).
    private static final Set<String> expected = new LinkedHashSet<>();
    private static Method runAllTasks;
    // The private fields `owing` reads (CAL-1268): the connections ServerConnectionListener's
    // next tick adds to its list, a login's state, a configuration's task, and the packets the
    // PacketProcessor holds for the next tick's start, each a listener and a packet.
    private static Field pendingConnections;
    private static Field loginState;
    private static Field currentTask;
    private static Field packetsToBeHandled;
    private static Field queuedListener;
    private static Field queuedPacket;
    // A login's private requestedUsername, the name its hello carried, which `unmet` reads
    // (CAL-1345).
    private static Field requestedUsername;

    private Gate() {
    }

    static void start() {
        on = true;
    }

    /** With {@code unpaced}: the next tick starts as soon as the gate opens (CAL-1229). */
    static void unpace() {
        unpaced = true;
    }

    /**
     * As a listener's sent {@code packet}: a time packet, a batch's end, a tick's end or a sync to
     * a player counts; with {@code unpaced}, anything else marks the player sent something since
     * its last tick's end or sync (CAL-1229).
     */
    public static void sent(Object listener, Object packet) {
        if (!on || !(listener instanceof ServerGamePacketListenerImpl)) {
            return;
        }
        boolean marker = packet instanceof ClientboundCustomPayloadPacket c && c.payload() instanceof DiscardedPayload d
            && (TICK.equals(d.id()) || SYNC.equals(d.id()));
        boolean counted = marker || packet instanceof ClientboundSetTimePacket || packet instanceof ClientboundChunkBatchFinishedPacket;
        synchronized (told) {
            if (unpaced) {
                if (marker) {
                    unsynced.remove(listener);
                } else {
                    unsynced.add(listener);
                }
            }
            if (counted) {
                told.computeIfAbsent(listener, k -> new long[2])[0]++;
            }
        }
    }

    /**
     * As a player's listener reads a custom payload: {@code calcite:ack/N} says it's read N, and
     * {@code calcite:expect/NAME} that it's opening a connection for NAME (CAL-1345).
     */
    public static void payload(Object listener, Object packet) {
        if (!on || !(listener instanceof ServerGamePacketListenerImpl) || !(packet instanceof ServerboundCustomPayloadPacket p)) {
            return;
        }
        Identifier id = p.payload().type().id();
        long read = acked(id);
        if (read < 0) {
            String name = expecting(id.getNamespace(), id.getPath());
            if (name != null) {
                synchronized (told) {
                    expected.add(name);
                }
            }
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

    /**
     * The NAME, in lowercase, of a channel {@code calcite:expect/NAME}, or null for any other:
     * NAME is 1 to 16 of a player name's letters, digits and underscores (CAL-1345).
     */
    static String expecting(String namespace, String path) {
        if (!"calcite".equals(namespace) || !path.startsWith(EXPECT) || path.length() == EXPECT.length()
                || path.length() > EXPECT.length() + 16) {
            return null;
        }
        for (int i = EXPECT.length(); i < path.length(); i++) {
            char c = path.charAt(i);
            if (!(c >= 'a' && c <= 'z' || c >= '0' && c <= '9' || c == '_')) {
                return null;
            }
        }
        return path.substring(EXPECT.length());
    }

    // Whether every player still connected has said it's read every time packet and batch's end
    // it was sent, no connection not yet in play owes the server an answer (CAL-1268), and every
    // name the bot's said it's opening a connection for has come (CAL-1345). One that's gone is
    // forgotten.
    private static boolean open(MinecraftServer s) {
        synchronized (told) {
            boolean open = true;
            Iterator<Map.Entry<Object, long[]>> it = told.entrySet().iterator();
            while (it.hasNext()) {
                Map.Entry<Object, long[]> e = it.next();
                if (!((ServerGamePacketListenerImpl) e.getKey()).isAcceptingMessages()) {
                    unsynced.remove(e.getKey());
                    it.remove();
                } else if (e.getValue()[1] < e.getValue()[0]) {
                    open = false;
                }
            }
            if (!open) {
                return false;
            }
        }
        return owing(s).isEmpty() && unmet(s).isEmpty();
    }

    // Lets every player's client off what it hasn't said it's read, every connection off the
    // answer it owes for good, and the ticks off each name that hasn't come, naming them.
    private static String forgive(MinecraftServer s) {
        StringBuilder who = new StringBuilder();
        List<Connection> owing = owing(s);
        List<String> unmet = unmet(s);
        synchronized (told) {
            for (Map.Entry<Object, long[]> e : told.entrySet()) {
                long[] counts = e.getValue();
                if (counts[1] < counts[0]) {
                    who.append(' ').append(((ServerGamePacketListenerImpl) e.getKey()).getPlayer().getScoreboardName())
                            .append(" (").append(counts[1]).append(" of ").append(counts[0]).append(')');
                    counts[1] = counts[0];
                }
            }
            for (Connection c : owing) {
                PacketListener l = c.getPacketListener();
                String name = l instanceof ServerLoginPacketListenerImpl login ? login.getUserName()
                        : l instanceof ServerConfigurationPacketListenerImpl config ? config.getOwner().name()
                        : c.getLoggableAddress(true);
                who.append(' ').append(name).append(" (").append(l == null ? "handshake" : l.protocol().id()).append(')');
                forgiven.add(c);
            }
            for (String name : unmet) {
                who.append(' ').append(name).append(" (expected)");
            }
            expected.clear();
        }
        return who.toString();
    }

    /**
     * The names the bot's said it's opening a connection for that no connection's hello has
     * carried yet, forgetting those one has (CAL-1345): a login's requested name, a configuration's
     * or a player's profile's, of a connection ServerConnectionListener has or adds as its next
     * tick starts, matched ignoring case.
     */
    private static List<String> unmet(MinecraftServer s) {
        synchronized (told) {
            if (expected.isEmpty()) {
                return List.of();
            }
        }
        List<String> names = new ArrayList<>();
        try {
            for (Connection c : connections(s)) {
                PacketListener l = c.getPacketListener();
                String name = l instanceof ServerLoginPacketListenerImpl ? (String) requestedUsername.get(l)
                        : l instanceof ServerCommonPacketListenerImpl common ? common.getOwner().name()
                        : null;
                if (name != null) {
                    names.add(name.toLowerCase(Locale.ROOT));
                }
            }
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("agent: can't read the server's connections", e);
        }
        synchronized (told) {
            expected.removeAll(names);
            return new ArrayList<>(expected);
        }
    }

    /**
     * The connections not yet in play that owe the server an answer the next tick waits for, and
     * aren't let off it (CAL-1268): those ServerConnectionListener has or adds as its next tick
     * starts, open or opening, whose listener is the handshake's, a login's waiting for the
     * client's hello, key or acknowledgement, or a configuration's whose task waits for the client
     * while its answer isn't queued for the next tick's start. A configuration's listener whose
     * task is none yet is one the login's acknowledgement is starting on the connection's thread.
     */
    private static List<Connection> owing(MinecraftServer s) {
        List<Connection> out = new ArrayList<>();
        try {
            List<Connection> all = connections(s);
            synchronized (told) {
                forgiven.removeIf(c -> !c.isConnecting() && !c.isConnected());
                all.removeIf(forgiven::contains);
            }
            for (Connection c : all) {
                if ((c.isConnecting() || c.isConnected()) && owes(s, c.getPacketListener())) {
                    out.add(c);
                }
            }
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("agent: can't read the server's connections", e);
        }
        return out;
    }

    // The connections ServerConnectionListener has, and those it adds as its next tick starts,
    // reading the private fields `owing` and `unmet` read the first time.
    private static List<Connection> connections(MinecraftServer s) throws ReflectiveOperationException {
        ServerConnectionListener listener = s.getConnection();
        if (pendingConnections == null) {
            Field pending = ServerConnectionListener.class.getDeclaredField("pendingConnections");
            pending.setAccessible(true);
            Field state = ServerLoginPacketListenerImpl.class.getDeclaredField("state");
            state.setAccessible(true);
            Field requested = ServerLoginPacketListenerImpl.class.getDeclaredField("requestedUsername");
            requested.setAccessible(true);
            Field task = ServerConfigurationPacketListenerImpl.class.getDeclaredField("currentTask");
            task.setAccessible(true);
            Field queue = PacketProcessor.class.getDeclaredField("packetsToBeHandled");
            queue.setAccessible(true);
            Class<?> queued = Class.forName("net.minecraft.network.PacketProcessor$ListenerAndPacket");
            Field queuedL = queued.getDeclaredField("listener");
            queuedL.setAccessible(true);
            Field queuedP = queued.getDeclaredField("packet");
            queuedP.setAccessible(true);
            loginState = state;
            requestedUsername = requested;
            currentTask = task;
            packetsToBeHandled = queue;
            queuedListener = queuedL;
            queuedPacket = queuedP;
            pendingConnections = pending;
        }
        List<Connection> all = new ArrayList<>();
        List<Connection> listed = listener.getConnections();
        synchronized (listed) {
            all.addAll(listed);
        }
        for (Object c : (Queue<?>) pendingConnections.get(listener)) {
            all.add((Connection) c);
        }
        return all;
    }

    // Whether a connection whose listener is `l` owes the server an answer (CAL-1268).
    private static boolean owes(MinecraftServer s, PacketListener l) throws ReflectiveOperationException {
        if (l == null || l instanceof ServerHandshakePacketListenerImpl) {
            return true;
        }
        if (l instanceof ServerLoginPacketListenerImpl) {
            String state = ((Enum<?>) loginState.get(l)).name();
            return state.equals("HELLO") || state.equals("KEY") || state.equals("APPLYING_ENCRYPTION") || state.equals("PROTOCOL_SWITCHING");
        }
        if (!(l instanceof ServerConfigurationPacketListenerImpl)) {
            return false;
        }
        Object task = currentTask.get(l);
        if (task instanceof PrepareSpawnTask) {
            return false;
        }
        if (task == null) {
            return true;
        }
        for (Object e : (Queue<?>) packetsToBeHandled.get(s.packetProcessor())) {
            if (queuedListener.get(e) == l && answers(queuedPacket.get(e))) {
                return false;
            }
        }
        return true;
    }

    // Whether `packet`, queued for the next tick's start, is a configuration task's answer: the
    // known packs, the end of configuration, or a resource pack's last word (CAL-1268).
    private static boolean answers(Object packet) {
        return packet instanceof ServerboundSelectKnownPacks || packet instanceof ServerboundFinishConfigurationPacket
                || packet instanceof ServerboundResourcePackPacket r && r.action().isTerminal();
    }

    /**
     * When {@code CriterionProgress.grant} has a criterion obtained: with {@code unpaced}, the
     * Overworld's game time's, a tick's 50 ms after {@link #OBTAINED_EPOCH}, as Calcite's
     * {@code rig-unpaced} has it, since the wall clock no longer keeps the game's time, and a
     * {@code /reload} orders advancements by the second each was obtained (D572); else, or before
     * the first tick's done, {@code Instant.now()} (CAL-1229).
     */
    public static Instant obtained() {
        MinecraftServer s = server;
        if (!on || !unpaced || s == null) {
            return Instant.now();
        }
        return Instant.ofEpochMilli(OBTAINED_EPOCH + s.overworld().getGameTime() * TICK_MILLIS);
    }

    /**
     * As {@code waitUntilNextTick} starts, the tick done, with {@code unpaced}: each player's told
     * so on {@code calcite:tick}, after all the tick sent it, which the next tick waits for the
     * bot to say it's read, as it does a time packet (CAL-1229).
     */
    public static void ticked(Object server) {
        if (!on || !unpaced) {
            return;
        }
        Gate.server = (MinecraftServer) server;
        for (ServerPlayer player : ((MinecraftServer) server).getPlayerList().getPlayers()) {
            player.connection.send(new ClientboundCustomPayloadPacket(new DiscardedPayload(TICK)));
        }
    }

    /**
     * As {@code waitUntilNextTick} starts, after {@link #ticked}: whether its wait for the next
     * tick's time is cut short, with {@code unpaced}, while the server's ticks run, so the next
     * tick starts as soon as the gate opens (CAL-1229). Not the waits of {@code prepareLevels},
     * before the first tick, nor of the stop's saves, nor those of a server paused empty, which
     * would only spin; a server that doesn't pause keeps its clock while it's empty.
     */
    public static boolean cut(Object server) {
        cutting = false;
        if (!on || !unpaced) {
            return false;
        }
        MinecraftServer s = (MinecraftServer) server;
        if (!s.isRunning() || s.getTickCount() == 0) {
            return false;
        }
        if (s.getPlayerCount() == 0) {
            try {
                if (emptyTicks == null) {
                    Field f = MinecraftServer.class.getDeclaredField("emptyTicks");
                    f.setAccessible(true);
                    Method m = MinecraftServer.class.getDeclaredMethod("pauseWhenEmptySeconds");
                    m.setAccessible(true);
                    pauseWhenEmptySeconds = m;
                    emptyTicks = f;
                }
                int threshold = (int) pauseWhenEmptySeconds.invoke(s) * 20;
                if (threshold <= 0 || emptyTicks.getInt(s) >= threshold) {
                    return false;
                }
            } catch (InvocationTargetException e) {
                throw new IllegalStateException("agent: the server's pause", e.getCause());
            } catch (ReflectiveOperationException e) {
                throw new IllegalStateException("agent: can't read the server's pause", e);
            }
        }
        cutting = true;
        return true;
    }

    /**
     * As {@code waitUntilNextTick} returns, after {@link #await} and {@code settled}, with
     * {@code unpaced}: each player sent anything since its last tick's end or sync is sent a sync,
     * on {@code calcite:sync}, and the next tick waits for the bot to have read it, so what it
     * answers at once of what the server's tasks sent between ticks is in before that tick, as on
     * the server's clock; and so again while more is sent (CAL-1229).
     */
    public static void synced(Object server) {
        if (!on || !unpaced) {
            return;
        }
        for (int round = 0; round < SYNC_ROUNDS; round++) {
            List<ServerGamePacketListenerImpl> behind = new ArrayList<>();
            synchronized (told) {
                for (Object l : unsynced) {
                    if (((ServerGamePacketListenerImpl) l).isAcceptingMessages()) {
                        behind.add((ServerGamePacketListenerImpl) l);
                    }
                }
            }
            if (behind.isEmpty()) {
                return;
            }
            for (ServerGamePacketListenerImpl l : behind) {
                l.send(new ClientboundCustomPayloadPacket(new DiscardedPayload(SYNC)));
            }
            await(server);
            Agent.settled(server);
        }
        System.err.println("agent: what's sent between ticks hasn't stopped in " + SYNC_ROUNDS + " syncs; the tick goes on");
    }

    /**
     * As {@code waitUntilNextTick} returns: whether its wait was cut short, so the next tick's
     * time is a tick from when it starts, as a server on its clock has it (CAL-1229).
     */
    public static boolean wasCut() {
        return cutting;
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
        if (!open(s)) {
            long from = System.nanoTime();
            s.managedBlock(() -> open(s) || System.nanoTime() - from >= GIVE_UP_NANOS);
            long took = (System.nanoTime() - from) / 1_000_000L;
            if (!open(s)) {
                System.err.println("agent: no ack or answer in " + took + " ms from" + forgive(s) + "; the tick goes on");
            } else if (!unpaced || took >= TICK_MILLIS) {
                // With `unpaced` every tick waits for the acks, so only a wait a server on its
                // clock would have had too, a tick's time or more, is told (CAL-1229).
                System.err.println("agent: the gate held the tick " + took + " ms for its players' acks and answers");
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
