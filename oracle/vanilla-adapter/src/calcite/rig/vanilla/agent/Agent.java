package calcite.rig.vanilla.agent;

import java.lang.classfile.ClassFile;
import java.lang.classfile.ClassHierarchyResolver;
import java.lang.classfile.ClassTransform;
import java.lang.classfile.CodeBuilder;
import java.lang.classfile.CodeElement;
import java.lang.classfile.CodeTransform;
import java.lang.classfile.MethodModel;
import java.lang.classfile.MethodTransform;
import java.lang.classfile.Opcode;
import java.lang.classfile.instruction.FieldInstruction;
import java.lang.classfile.instruction.InvokeInstruction;
import java.lang.classfile.instruction.NewObjectInstruction;
import java.lang.classfile.instruction.ReturnInstruction;
import java.lang.constant.ClassDesc;
import java.lang.constant.ConstantDescs;
import java.lang.constant.MethodTypeDesc;
import java.lang.instrument.ClassFileTransformer;
import java.lang.instrument.Instrumentation;
import java.nio.file.Path;
import java.security.ProtectionDomain;

/**
 * The rig's Java agent (P6.1, D311): it makes a vanilla server's levels draw the same from run to
 * run, and from what Calcite draws with the same seed, and can write every draw a level's random
 * makes to a tape.
 *
 * <p>Started as
 * {@code -javaagent:agent.jar=seed=N[,tape=PATH][,reseed=T][,reseed:LEVEL=T]...[,ticks=S][,trace=PATH[,controls]][,mobtape=ID]...[,gate][,lighttrace=PATH]}.
 * With {@code lighttrace}, {@link Lights} writes the light engine's runs and chunk light steps to
 * PATH (CAL-546).
 * With {@code gate}, the next tick waits for the players' clients to say they've read each time
 * packet they were sent, {@link Gate} (CAL-539).
 * Each {@code ServerLevel}'s constructor, once {@code Level}'s returns, calls {@link Levels#made},
 * which seeds the level's random with {@code mixStafford13(N ^ name.hashCode())}, with the name
 * the dimension's, such as {@code minecraft:overworld}, and sets the entity counter back to 0 as
 * the Overworld's is made, before anything else draws from it (D623). With {@code reseed=T},
 * {@code ServerLevel.tick} calls {@link Levels#ticking} as it starts, which seeds the level's
 * random so again the first time its tick starts at game time T or later (D316), or, for the
 * level of a dimension named with {@code reseed:LEVEL=T}, at that T (D671). With {@code ticks=S},
 * the first level seeded again sets the game rule {@code random_tick_speed} to S, which the rig
 * keeps at 0 till then, so no random tick changes a block while the randoms differ (CAL-301).
 * {@code LegacyRandomSource.next}, which every draw of a level's random comes down to, hands
 * {@link Tape#drew} each value it returns, which writes those of a level's random to the tape.
 * {@code Entity}'s constructor, once it's given the entity its ID and before it calls
 * {@code defineSynchedData}, hands the entity to {@link Entities#made}, which seeds its random from
 * the seed and its ID (CAL-148). With {@code trace=PATH},
 * {@code ServerLevel.tickNonPassenger} hands each entity it's ticked to {@link Trace#ticked} as its
 * {@code tick()} returns, and {@code tickPassenger} each rider as its {@code rideTick()} returns,
 * before what rides it ticks (CAL-419), which writes a living one's state, and {@code ServerPlayer.doTick} hands the player to
 * {@link Trace#played} as it returns (CAL-159); with {@code controls} too, a mob's line has its
 * controls (CAL-180). {@code Brain.Provider.makeBrain} hands the entity it's making a brain for
 * to {@link Entities#braining} as it starts and calls
 * {@link Entities#brained} as it returns, and each of {@code ShufflingList}'s constructors hands
 * its random to {@link Entities#shuffling} as it returns, which seeds it (CAL-160).
 * {@code InsideBrownianWalk}'s {@code Collections.shuffle}, which draws from a random of its own
 * vanilla seeds from the clock, is {@link Entities#shuffle} instead, with the mob it walks, and so
 * is {@code LongJumpToRandomPos}'s shuffle of its jump's angles, with the mob that jumps (CAL-207).
 * {@code AcquirePoi} gathers the points it may take with {@link #ordered}, a {@code LinkedHashSet},
 * nearest first, where vanilla's {@code HashSet} orders them by their type's identity hash
 * (CAL-1082).
 * The dragon fight's respawn builds each spike again with {@link Levels#pillars}' random, seeded
 * from the game time, where vanilla's is unseeded (D672), each {@code Raid}'s random is
 * {@link Levels#raid}'s, seeded by how many raids came before it, where vanilla's is unseeded
 * (CAL-167), a living entity's effects are kept in the order they came, {@link #linked},
 * where vanilla's {@code HashMap} orders them by their holders' identity hashes (CAL-167),
 * {@code AttributeMap} keeps its instances, and those to sync and to update, in the order they
 * came, in fastutil's linked map and sets, where its open hash ones go by identity hashes
 * (CAL-602), and
 * {@code ChunkMap} saves chunks by
 * {@link Levels#saveMillis}, the game time's clock, where vanilla's is the wall clock's (D673),
 * and its eager saves 20 a tick whatever its IO worker has in flight (CAL-1276).
 * {@code DistanceManager} keeps the holders a distance update changed the levels of,
 * {@code chunksToUpdateFutures}, in fastutil's linked set, so their futures are updated in the
 * order the update reached them, as Calcite updates them (D177), where vanilla's open hash set
 * goes by their identity hashes (CAL-1346).
 * The server's thread waits, as it hands the light engine what makes 1,000 tasks, for the light
 * thread to run them, so that run reads the blocks as the server's thread left them,
 * {@link Lights} (CAL-546). A chunk's {@code INITIALIZE_LIGHT} step hands it its light engine
 * before it fills its sky light sources, and {@code ProtoChunk.setBlockState} tells light of a
 * block where the chunk has its light engine as well as where its status is
 * {@code INITIALIZE_LIGHT} or later, so a block a neighbour's {@code FEATURES} step sets while the
 * step runs is lit, where vanilla's lights it as air (CAL-546). Between ticks, before the server's
 * thread parks and as its wait for the next tick ends, it waits till the levels' chunk work, their
 * workers', the chunk steps' tasks on the shared background workers, light's, the ticket
 * throttler's, main-thread tasks' and IO reads', is done and no holder has a generation task,
 * {@link #settleWorkers} and {@link #settled} (CAL-312, CAL-541, CAL-719, CAL-1349).
 *
 * <p>This class names no game class, so loading it loads none: {@code ServerLevel} and
 * {@code LegacyRandomSource} must load after the transformer is in place to be changed.
 */
public final class Agent {
    private static final String LEVEL = "net/minecraft/server/level/ServerLevel";
    private static final String BASE = "net/minecraft/world/level/Level";
    private static final String LEGACY = "net/minecraft/world/level/levelgen/LegacyRandomSource";
    private static final String ENTITY = "net/minecraft/world/entity/Entity";
    private static final String PLAYER = "net/minecraft/server/level/ServerPlayer";
    private static final String PROVIDER = "net/minecraft/world/entity/ai/Brain$Provider";
    private static final String SHUFFLING = "net/minecraft/world/entity/ai/behavior/ShufflingList";
    private static final String INSIDE = "net/minecraft/world/entity/ai/behavior/InsideBrownianWalk";
    private static final String LONG_JUMP = "net/minecraft/world/entity/ai/behavior/LongJumpToRandomPos";
    private static final String ACQUIRE = "net/minecraft/world/entity/ai/behavior/AcquirePoi";
    private static final String PILLARS = "net/minecraft/world/level/dimension/end/DragonRespawnStage$3";
    private static final String CHUNKS = "net/minecraft/server/level/ChunkMap";
    private static final String RAID = "net/minecraft/world/entity/raid/Raid";
    private static final String LIVING = "net/minecraft/world/entity/LivingEntity";
    private static final String REGION = "net/minecraft/server/level/WorldGenRegion";
    private static final String SERVER = "net/minecraft/server/MinecraftServer";
    private static final String COMMON = "net/minecraft/server/network/ServerCommonPacketListenerImpl";
    private static final String GAME = "net/minecraft/server/network/ServerGamePacketListenerImpl";
    private static final String LIGHT = "net/minecraft/server/level/ThreadedLevelLightEngine";
    private static final String STEPS = "net/minecraft/world/level/chunk/status/ChunkStatusTasks";
    private static final String PROTO = "net/minecraft/world/level/chunk/ProtoChunk";
    private static final String ATTRIBUTES = "net/minecraft/world/entity/ai/attributes/AttributeMap";
    private static final String IO = "net/minecraft/world/level/chunk/storage/IOWorker";
    private static final String TRACING = "net/minecraft/TracingExecutor";
    private static final String CRITERION = "net/minecraft/advancements/CriterionProgress";
    private static final String LOOP = "net/minecraft/util/thread/BlockableEventLoop";
    private static final String DISTANCE = "net/minecraft/server/level/DistanceManager";
    private static final String CHUNK_QUEUE = "net/minecraft/server/level/ChunkTaskPriorityQueue";
    private static final String GENERATION_TASK = "net/minecraft/server/level/ChunkGenerationTask";

    private Agent() {
    }

    /**
     * The map a living entity keeps its effects in, where vanilla's is the {@code HashMap}
     * {@code from} (CAL-167): a {@code LinkedHashMap} of what it holds, so they go in the order
     * they came.
     */
    public static <K, V> java.util.Map<K, V> linked(java.util.Map<K, V> from) {
        return new java.util.LinkedHashMap<>(from);
    }

    /**
     * The collector {@code AcquirePoi} gathers the points it may take with, where vanilla's is
     * {@code Collectors.toSet()} (CAL-1082): a {@code LinkedHashSet}, so they go in the stream's
     * order, nearest first.
     */
    public static <T> java.util.stream.Collector<T, ?, java.util.Set<T>> ordered() {
        return java.util.stream.Collectors.toCollection(java.util.LinkedHashSet::new);
    }

    public static void premain(String arguments, Instrumentation inst) {
        if ("dispatcher".equals(arguments)) {
            inst.addTransformer(new Transformer(true));
            return;
        }
        Long seed = null;
        Path tape = null;
        Path trace = null;
        boolean controls = false;
        boolean gate = false;
        boolean unpaced = false;
        long reseed = -1;
        for (String part : (arguments == null ? "" : arguments).split(",")) {
            if (part.isEmpty()) {
                continue;
            }
            int eq = part.indexOf('=');
            String key = eq < 0 ? part : part.substring(0, eq);
            String value = eq < 0 ? "" : part.substring(eq + 1);
            if (key.startsWith("reseed:")) {
                Levels.reseedAt(key.substring("reseed:".length()), Long.parseLong(value));
                continue;
            }
            switch (key) {
                case "seed" -> seed = Long.parseLong(value);
                case "tape" -> tape = Path.of(value);
                case "reseed" -> reseed = Long.parseLong(value);
                case "ticks" -> Levels.ticksAfter(Integer.parseInt(value));
                case "trace" -> trace = Path.of(value);
                case "controls" -> controls = true;
                case "gate" -> gate = true;
                case "unpaced" -> unpaced = true;
                case "mobtape" -> Entities.tapeMob(Integer.parseInt(value));
                case "lighttrace" -> Lights.traceTo(Path.of(value));
                default -> throw new IllegalArgumentException("agent: unknown argument " + key);
            }
        }
        if (seed == null) {
            throw new IllegalArgumentException("agent: no seed=N given");
        }
        // Ticks back to back are the gate's: without it nothing would hold them for the bot.
        if (unpaced && !gate) {
            throw new IllegalArgumentException("agent: unpaced needs gate");
        }
        Tape.start(seed, tape);
        Trace.start(trace, controls);
        Levels.reseedAt(reseed);
        inst.addTransformer(new Transformer(false));
        // Turned on once the transformer's in place, as the gate's class names the server's.
        if (gate) {
            Gate.start();
        }
        if (unpaced) {
            Gate.unpace();
        }
    }

    private static final class Transformer implements ClassFileTransformer {
        private final boolean dispatcherOnly;

        Transformer(boolean dispatcherOnly) {
            this.dispatcherOnly = dispatcherOnly;
        }

        @Override
        public byte[] transform(ClassLoader loader, String name, Class<?> redefined, ProtectionDomain domain, byte[] bytes) {
            boolean generationTask = dispatcherOnly && GENERATION_TASK.equals(name);
            if (dispatcherOnly && !CHUNK_QUEUE.equals(name) && !STEPS.equals(name) && !generationTask) return null;
            if (!LEVEL.equals(name) && !LEGACY.equals(name) && !ENTITY.equals(name) && !PLAYER.equals(name)
                    && !PROVIDER.equals(name) && !SHUFFLING.equals(name) && !INSIDE.equals(name) && !LONG_JUMP.equals(name) && !ACQUIRE.equals(name) && !PILLARS.equals(name)
                    && !CHUNKS.equals(name) && !RAID.equals(name) && !LIVING.equals(name) && !REGION.equals(name)
                    && !SERVER.equals(name) && !COMMON.equals(name) && !GAME.equals(name) && !LIGHT.equals(name)
                    && !STEPS.equals(name) && !PROTO.equals(name) && !ATTRIBUTES.equals(name) && !IO.equals(name)
                    && !TRACING.equals(name) && !CRITERION.equals(name) && !LOOP.equals(name) && !DISTANCE.equals(name)
                    && !(CHUNK_QUEUE.equals(name) && DispatcherTrace.enabled()) && !generationTask) {
                return null;
            }
            try {
                ClassLoader from = loader != null ? loader : ClassLoader.getSystemClassLoader();
                ClassFile cf = ClassFile.of(ClassFile.ClassHierarchyResolverOption.of(
                        ClassHierarchyResolver.defaultResolver().orElse(ClassHierarchyResolver.ofResourceParsing(from))));
                return LEVEL.equals(name) ? level(cf, bytes) : ENTITY.equals(name) ? entity(cf, bytes)
                        : PLAYER.equals(name) ? player(cf, bytes) : PROVIDER.equals(name) ? provider(cf, bytes)
                        : SHUFFLING.equals(name) ? shuffling(cf, bytes) : INSIDE.equals(name) ? inside(cf, bytes, "net.minecraft.world.entity.PathfinderMob", "InsideBrownianWalk")
                        : LONG_JUMP.equals(name) ? inside(cf, bytes, "net.minecraft.world.entity.Mob", "LongJumpToRandomPos")
                        : ACQUIRE.equals(name) ? acquire(cf, bytes)
                        : PILLARS.equals(name) ? pillars(cf, bytes) : CHUNKS.equals(name) ? chunks(cf, bytes)
                        : RAID.equals(name) ? raid(cf, bytes) : LIVING.equals(name) ? living(cf, bytes)
                        : REGION.equals(name) ? region(cf, bytes) : SERVER.equals(name) ? server(cf, bytes)
                        : COMMON.equals(name) ? common(cf, bytes) : GAME.equals(name) ? game(cf, bytes)
                        : LIGHT.equals(name) ? light(cf, bytes)
                        : STEPS.equals(name) ? (dispatcherOnly ? chunkFeatures(cf, bytes) : steps(cf, bytes))
                        : PROTO.equals(name) ? proto(cf, bytes)
                        : ATTRIBUTES.equals(name) ? attributes(cf, bytes) : IO.equals(name) ? io(cf, bytes)
                        : TRACING.equals(name) ? tracing(cf, bytes)
                        : CRITERION.equals(name) ? criterion(cf, bytes)
                        : LOOP.equals(name) ? loop(cf, bytes)
                        : DISTANCE.equals(name) ? distance(cf, bytes)
                        : CHUNK_QUEUE.equals(name) ? chunkQueue(cf, bytes)
                        : generationTask ? generationTask(cf, bytes)
                        : legacy(cf, bytes);
            } catch (Throwable t) {
                // A transformer's exception is swallowed by the JVM, and the class loads unchanged,
                // so the run would go on unseeded: stop it instead.
                t.printStackTrace();
                Runtime.getRuntime().halt(70);
                return null;
            }
        }
    }

    private static byte[] generationTask(ClassFile cf, byte[] bytes) {
        ClassDesc task = ClassDesc.ofInternalName(GENERATION_TASK);
        ClassDesc pos = ClassDesc.of("net.minecraft.world.level.ChunkPos");
        ClassDesc status = ClassDesc.of("net.minecraft.world.level.chunk.status.ChunkStatus");
        ClassDesc trace = ClassDesc.of("calcite.rig.vanilla.agent.DispatcherTrace");
        ClassDesc future = ClassDesc.of("java.util.concurrent.CompletableFuture");
        ClassTransform layer = ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString("scheduleLayer"), new CodeTransform() {
                    @Override
                    public void atStart(CodeBuilder b) {
                        b.aload(0).getfield(task, "pos", pos).invokevirtual(pos, "pack", MethodTypeDesc.of(ConstantDescs.CD_long))
                                .aload(1).invokevirtual(status, "getName", MethodTypeDesc.of(ConstantDescs.CD_String))
                                .aload(0).invokestatic(trace, "layer", MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_long, ConstantDescs.CD_String, ConstantDescs.CD_Object));
                    }

                    @Override
                    public void accept(CodeBuilder b, CodeElement e) {
                        if (e instanceof ReturnInstruction) {
                            b.invokestatic(trace, "endLayer", MethodTypeDesc.of(ConstantDescs.CD_void));
                        }
                        b.with(e);
                    }
                });
        ClassTransform wait = ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString("waitForScheduledLayer"), (b, e) -> {
                    if (e instanceof ReturnInstruction) {
                        b.aload(0).invokestatic(trace, "featureWait",
                                MethodTypeDesc.of(future, future, ConstantDescs.CD_Object));
                    }
                    b.with(e);
                });
        return cf.transformClass(cf.parse(cf.transformClass(cf.parse(bytes), layer)), wait);
    }

    private static byte[] chunkFeatures(ClassFile cf, byte[] bytes) {
        ClassDesc access = ClassDesc.of("net.minecraft.world.level.chunk.ChunkAccess");
        ClassDesc pos = ClassDesc.of("net.minecraft.world.level.ChunkPos");
        ClassDesc trace = ClassDesc.of("calcite.rig.vanilla.agent.DispatcherTrace");
        return cf.transformClass(cf.parse(bytes), ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString("generateFeatures"), new CodeTransform() {
                    @Override
                    public void atStart(CodeBuilder b) {
                        b.aload(0).aload(3).invokevirtual(access, "getPos", MethodTypeDesc.of(pos))
                                .invokevirtual(pos, "pack", MethodTypeDesc.of(ConstantDescs.CD_long))
                                .invokestatic(trace, "features", MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object, ConstantDescs.CD_long));
                    }

                    @Override
                    public void accept(CodeBuilder b, CodeElement e) {
                        b.with(e);
                    }
                }));
    }

    private static byte[] chunkQueue(ClassFile cf, byte[] bytes) {
        ClassDesc queue = ClassDesc.ofInternalName(CHUNK_QUEUE);
        ClassDesc chunk = ClassDesc.of("net.minecraft.world.level.ChunkPos");
        ClassDesc trace = ClassDesc.of("calcite.rig.vanilla.agent.DispatcherTrace");
        var enqueue = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object, ConstantDescs.CD_String,
                ConstantDescs.CD_long, ConstantDescs.CD_int);
        var resort = enqueue.insertParameterTypes(4, ConstantDescs.CD_int);
        var pop = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object, ConstantDescs.CD_Object,
                ConstantDescs.CD_String, ConstantDescs.CD_int);
        return cf.transformClass(cf.parse(bytes), (cb, element) -> {
            if (!(element instanceof MethodModel method)) {
                cb.with(element);
                return;
            }
            String name = method.methodName().stringValue();
            if (!name.equals("submit") && !name.equals("resortChunkTasks") && !name.equals("pop")) {
                cb.with(method);
                return;
            }
            cb.transformMethod(method, MethodTransform.transformingCode(new CodeTransform() {
                private int priority;

                @Override
                public void atStart(CodeBuilder b) {
                    switch (name) {
                        case "submit" -> b.aload(0).aload(0).getfield(queue, "name", ConstantDescs.CD_String)
                                .lload(2).iload(4).invokestatic(trace, "enqueue", enqueue);
                        case "resortChunkTasks" -> b.aload(0).aload(0).getfield(queue, "name", ConstantDescs.CD_String)
                                .aload(2).invokevirtual(chunk, "pack", MethodTypeDesc.of(ConstantDescs.CD_long))
                                .iload(1).iload(3).invokestatic(trace, "resort", resort);
                        case "pop" -> {
                            priority = b.allocateLocal(java.lang.classfile.TypeKind.INT);
                            b.aload(0).getfield(queue, "topPriorityQueueIndex", ConstantDescs.CD_int).istore(priority);
                        }
                    }
                }

                @Override
                public void accept(CodeBuilder b, CodeElement e) {
                    if (name.equals("pop") && e instanceof ReturnInstruction) {
                        b.dup().aload(0).aload(0).getfield(queue, "name", ConstantDescs.CD_String)
                                .iload(priority).invokestatic(trace, "dequeue", pop);
                    }
                    b.with(e);
                }
            }));
        });
    }

    // ServerLevel's constructor hands the level to Levels.made once Level's constructor, which
    // makes its random, returns, and before the rest of it: the End's dragon fight draws its boss
    // bar's UUID from the level's random as it's made, as Calcite's does from the seeded one
    // (D623). Its tick hands it to Levels.ticking as it starts, tickNonPassenger hands it and
    // the entity to Trace.ticked as the entity's tick() returns, and tickPassenger it and the
    // rider as the rider's rideTick() returns (CAL-419). Its getNextEntityId, asked off the
    // server's thread, as a worker generating a chunk makes an entity, gives Levels.offThreadId
    // in place of ENTITY_COUNTER's next (CAL-558).
    private static byte[] level(ClassFile cf, byte[] bytes) {
        MethodTypeDesc withLevel = MethodTypeDesc.of(ConstantDescs.CD_void, ClassDesc.ofInternalName(LEVEL));
        ClassDesc levels = ClassDesc.of("calcite.rig.vanilla.agent.Levels");
        int[] hooked = {0};
        CodeTransform made = (b, e) -> {
            b.with(e);
            if (e instanceof InvokeInstruction i && i.opcode() == Opcode.INVOKESPECIAL && i.name().equalsString("<init>")
                    && i.owner().asInternalName().equals(BASE)) {
                b.aload(0);
                b.invokestatic(levels, "made", withLevel);
                hooked[0]++;
            }
        };
        CodeTransform ticking = new CodeTransform() {
            @Override
            public void atStart(CodeBuilder b) {
                b.aload(0);
                b.invokestatic(levels, "ticking", withLevel);
            }

            @Override
            public void accept(CodeBuilder b, CodeElement e) {
                b.with(e);
            }
        };
        MethodTypeDesc withTwo = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object, ConstantDescs.CD_Object);
        CodeTransform ticked = (b, e) -> {
            b.with(e);
            if (e instanceof InvokeInstruction i && i.name().equalsString("tick") && i.typeSymbol().parameterCount() == 0) {
                b.aload(0);
                b.aload(1);
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Trace"), "ticked", withTwo);
            }
        };
        CodeTransform rode = (b, e) -> {
            b.with(e);
            if (e instanceof InvokeInstruction i && i.name().equalsString("rideTick") && i.typeSymbol().parameterCount() == 0) {
                b.aload(0);
                b.aload(2);
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Trace"), "ticked", withTwo);
            }
        };
        int[] ids = {0};
        CodeTransform offThread = new CodeTransform() {
            @Override
            public void atStart(CodeBuilder b) {
                java.lang.classfile.Label own = b.newLabel();
                b.aload(0);
                b.invokestatic(levels, "offThread", MethodTypeDesc.of(ConstantDescs.CD_boolean, ConstantDescs.CD_Object));
                b.ifeq(own);
                b.invokestatic(levels, "offThreadId", MethodTypeDesc.of(ConstantDescs.CD_int));
                b.ireturn();
                b.labelBinding(own);
                ids[0]++;
            }

            @Override
            public void accept(CodeBuilder b, CodeElement e) {
                b.with(e);
            }
        };
        ClassTransform both = (cb, ce) -> {
            if (ce instanceof MethodModel m && m.methodName().equalsString("<init>")) {
                cb.transformMethod(m, MethodTransform.transformingCode(made));
            } else if (ce instanceof MethodModel m && m.methodName().equalsString("getNextEntityId") && m.methodType().equalsString("()I")) {
                cb.transformMethod(m, MethodTransform.transformingCode(offThread));
            } else if (ce instanceof MethodModel m && m.methodName().equalsString("tickNonPassenger")) {
                cb.transformMethod(m, MethodTransform.transformingCode(ticked));
            } else if (ce instanceof MethodModel m && m.methodName().equalsString("tickPassenger")) {
                cb.transformMethod(m, MethodTransform.transformingCode(rode));
            } else if (ce instanceof MethodModel m && m.methodName().equalsString("tick")
                    && m.methodType().equalsString("(Ljava/util/function/BooleanSupplier;)V")) {
                cb.transformMethod(m, MethodTransform.transformingCode(ticking));
            } else {
                cb.with(ce);
            }
        };
        byte[] out = cf.transformClass(cf.parse(bytes), both);
        if (hooked[0] != 1) {
            throw new IllegalStateException("ServerLevel's constructors call Level's " + hooked[0] + " times, not once");
        }
        if (ids[0] != 1) {
            throw new IllegalStateException("ServerLevel has " + ids[0] + " getNextEntityId methods, not 1");
        }
        return out;
    }

    // Entity's constructor hands the entity to Entities.made once it's given the entity its ID,
    // which its field initializers only mark as unassigned, and before it calls
    // defineSynchedData: a zombie villager's draws its profession from the entity's random, as
    // Calcite's does from the seeded one (CAL-194). Nothing else draws from it until a subclass's
    // constructor does. The call's arguments are on the stack already, which the seeding leaves.
    // And snapTo(double, double, double, float, float), which each other snapTo calls, hands the
    // entity to Entities.placed as it returns, its place set, so a mob a chunk's decoration places
    // is seeded by it before it's finalized (CAL-1299).
    private static byte[] entity(ClassFile cf, byte[] bytes) {
        MethodTypeDesc withEntity = MethodTypeDesc.of(ConstantDescs.CD_void, ClassDesc.ofInternalName(ENTITY));
        MethodTypeDesc withOne = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object);
        ClassDesc entities = ClassDesc.of("calcite.rig.vanilla.agent.Entities");
        int[] hooked = {0};
        int[] snapped = {0};
        CodeTransform made = (b, e) -> {
            if (e instanceof InvokeInstruction i && i.name().equalsString("defineSynchedData")) {
                b.aload(0);
                b.invokestatic(entities, "made", withEntity);
                hooked[0]++;
            }
            b.with(e);
        };
        CodeTransform placed = (b, e) -> {
            if (e instanceof ReturnInstruction) {
                b.aload(0);
                b.invokestatic(entities, "placed", withOne);
                snapped[0]++;
            }
            b.with(e);
        };
        ClassTransform both = (cb, ce) -> {
            if (ce instanceof MethodModel m && m.methodName().equalsString("<init>")) {
                cb.transformMethod(m, MethodTransform.transformingCode(made));
            } else if (ce instanceof MethodModel m && m.methodName().equalsString("snapTo") && m.methodType().equalsString("(DDDFF)V")) {
                cb.transformMethod(m, MethodTransform.transformingCode(placed));
            } else {
                cb.with(ce);
            }
        };
        byte[] out = cf.transformClass(cf.parse(bytes), both);
        if (hooked[0] != 1) {
            throw new IllegalStateException("Entity's constructors call defineSynchedData " + hooked[0] + " times, not once");
        }
        if (snapped[0] != 1) {
            throw new IllegalStateException("Entity's snapTo(DDDFF) returns " + snapped[0] + " times, not once");
        }
        return out;
    }

    // ServerPlayer.doTick hands the player to Trace.played as it returns.
    private static byte[] player(ClassFile cf, byte[] bytes) {
        MethodTypeDesc withOne = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object);
        CodeTransform played = (b, e) -> {
            if (e instanceof ReturnInstruction) {
                b.aload(0);
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Trace"), "played", withOne);
            }
            b.with(e);
        };
        return cf.transformClass(cf.parse(bytes), ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString("doTick") && m.methodType().equalsString("()V"), played));
    }

    // Brain.Provider.makeBrain hands its body to Entities.braining as it starts, and calls
    // Entities.brained before it returns, the brain it returns left on the stack (CAL-160).
    private static byte[] provider(ClassFile cf, byte[] bytes) {
        ClassDesc entities = ClassDesc.of("calcite.rig.vanilla.agent.Entities");
        MethodTypeDesc withOne = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object);
        MethodTypeDesc withNone = MethodTypeDesc.of(ConstantDescs.CD_void);
        int[] hooked = {0};
        CodeTransform braining = new CodeTransform() {
            @Override
            public void atStart(CodeBuilder b) {
                b.aload(1);
                b.invokestatic(entities, "braining", withOne);
                hooked[0]++;
            }

            @Override
            public void accept(CodeBuilder b, CodeElement e) {
                if (e instanceof ReturnInstruction) {
                    b.invokestatic(entities, "brained", withNone);
                }
                b.with(e);
            }
        };
        byte[] out = cf.transformClass(cf.parse(bytes), ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString("makeBrain"), braining));
        if (hooked[0] != 1) {
            throw new IllegalStateException("Brain.Provider has " + hooked[0] + " makeBrain methods, not one");
        }
        return out;
    }

    // Each of ShufflingList's constructors hands its random to Entities.shuffling as it returns
    // (CAL-160).
    private static byte[] shuffling(ClassFile cf, byte[] bytes) {
        ClassDesc list = ClassDesc.ofInternalName(SHUFFLING);
        ClassDesc source = ClassDesc.of("net.minecraft.util.RandomSource");
        MethodTypeDesc withOne = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object);
        CodeTransform made = (b, e) -> {
            if (e instanceof ReturnInstruction) {
                b.aload(0);
                b.getfield(list, "random", source);
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Entities"), "shuffling", withOne);
            }
            b.with(e);
        };
        return cf.transformClass(cf.parse(bytes), ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString("<init>"), made));
    }

    // InsideBrownianWalk's Collections.shuffle(List) is Entities.shuffle(List, Object) instead,
    // with the mob the lambda that calls it is given, the first of its parameters that's a
    // PathfinderMob, loaded from its slot (CAL-160); LongJumpToRandomPos's alike, with the Mob
    // calculateOptimalJumpVector is given (CAL-207). `owner` names the class for its check.
    private static byte[] inside(ClassFile cf, byte[] bytes, String mobClass, String owner) {
        ClassDesc collections = ClassDesc.of("java.util.Collections");
        ClassDesc mob = ClassDesc.of(mobClass);
        MethodTypeDesc withTwo = MethodTypeDesc.of(ConstantDescs.CD_void, ClassDesc.of("java.util.List"), ConstantDescs.CD_Object);
        int[] hooked = {0};
        ClassTransform each = (cb, ce) -> {
            if (!(ce instanceof MethodModel m)) {
                cb.with(ce);
                return;
            }
            MethodTypeDesc type = m.methodTypeSymbol();
            int slot = (m.flags().flagsMask() & ClassFile.ACC_STATIC) != 0 ? 0 : 1;
            int body = -1;
            for (ClassDesc p : type.parameterList()) {
                if (p.equals(mob)) {
                    body = slot;
                    break;
                }
                slot += p.equals(ConstantDescs.CD_long) || p.equals(ConstantDescs.CD_double) ? 2 : 1;
            }
            int at = body;
            CodeTransform swap = (b, e) -> {
                if (at >= 0 && e instanceof InvokeInstruction i && i.owner().asSymbol().equals(collections)
                        && i.name().equalsString("shuffle") && i.typeSymbol().parameterCount() == 1) {
                    b.aload(at);
                    b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Entities"), "shuffle", withTwo);
                    hooked[0]++;
                    return;
                }
                b.with(e);
            };
            cb.transformMethod(m, MethodTransform.transformingCode(swap));
        };
        byte[] out = cf.transformClass(cf.parse(bytes), each);
        if (hooked[0] != 1) {
            throw new IllegalStateException(owner + " calls Collections.shuffle " + hooked[0] + " times, not once");
        }
        return out;
    }

    // AcquirePoi's Collectors.toSet(), which gathers the points of interest a mob may take, the
    // nearest 5 it can, into a HashSet of Pair(type, place), is Agent.ordered() instead, a
    // LinkedHashSet in the stream's order, nearest first (CAL-1082). Where no path reaches one of
    // them, each it hadn't tried is put off by a delay drawn in the set's order. A Pair's hash is
    // Objects.hashCode(type, place), and Holder.Reference has no hashCode of its own, so that
    // order went by the type's identity hash, which differs from run to run even where every
    // point is of one type: village-cats' fifth villager put off its four beds in another order
    // in some runs, and claimed its bed 35 ticks early. Calcite puts them off nearest first.
    private static byte[] acquire(ClassFile cf, byte[] bytes) {
        ClassDesc collectors = ClassDesc.of("java.util.stream.Collectors");
        MethodTypeDesc ordered = MethodTypeDesc.of(ClassDesc.of("java.util.stream.Collector"));
        int[] hooked = {0};
        CodeTransform swap = (b, e) -> {
            if (e instanceof InvokeInstruction i && i.opcode() == Opcode.INVOKESTATIC && i.owner().asSymbol().equals(collectors)
                    && i.name().equalsString("toSet") && i.typeSymbol().parameterCount() == 0) {
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Agent"), "ordered", ordered);
                hooked[0]++;
                return;
            }
            b.with(e);
        };
        byte[] out = cf.transformClass(cf.parse(bytes), ClassTransform.transformingMethodBodies(swap));
        if (hooked[0] != 1) {
            throw new IllegalStateException("AcquirePoi calls Collectors.toSet " + hooked[0] + " times, not once");
        }
        return out;
    }

    // The respawn's pillars' stage's RandomSource.create(), the random each spike it builds again
    // turns its crystal by, is Levels.pillars(level) instead, with the level its tick is given, the
    // first of its parameters (CAL-167).
    private static byte[] pillars(ClassFile cf, byte[] bytes) {
        ClassDesc source = ClassDesc.of("net.minecraft.util.RandomSource");
        MethodTypeDesc withLevel = MethodTypeDesc.of(source, ConstantDescs.CD_Object);
        int[] hooked = {0};
        CodeTransform swap = (b, e) -> {
            if (e instanceof InvokeInstruction i && i.opcode() == Opcode.INVOKESTATIC && i.owner().asSymbol().equals(source)
                    && i.name().equalsString("create") && i.typeSymbol().parameterCount() == 0) {
                b.aload(1);
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Levels"), "pillars", withLevel);
                hooked[0]++;
                return;
            }
            b.with(e);
        };
        byte[] out = cf.transformClass(cf.parse(bytes), ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString("tick"), swap));
        if (hooked[0] != 1) {
            throw new IllegalStateException("DragonRespawnStage's pillars call RandomSource.create " + hooked[0] + " times, not once");
        }
        return out;
    }

    // The map LivingEntity's constructor keeps its effects in, activeEffects, Maps.newHashMap()'s,
    // is Agent.linked(map) instead, a LinkedHashMap, so they're ticked, shown and saved in the
    // order they came, as Calcite keeps them, where a HashMap's order is its holders' identity
    // hashes', which differ from run to run (CAL-167).
    private static byte[] living(ClassFile cf, byte[] bytes) {
        ClassDesc map = ClassDesc.of("java.util.Map");
        MethodTypeDesc linked = MethodTypeDesc.of(map, map);
        int[] hooked = {0};
        CodeTransform swap = (b, e) -> {
            if (e instanceof FieldInstruction i && i.opcode() == Opcode.PUTFIELD && i.name().equalsString("activeEffects")) {
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Agent"), "linked", linked);
                hooked[0]++;
            }
            b.with(e);
        };
        byte[] out = cf.transformClass(cf.parse(bytes), ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString("<init>"), swap));
        if (hooked[0] != 1) {
            throw new IllegalStateException("LivingEntity's constructors set activeEffects " + hooked[0] + " times, not once");
        }
        return out;
    }

    // AttributeMap's map of instances, a fastutil Object2ObjectOpenHashMap keyed by holders, and
    // its two sets of instances, to sync and to update, ObjectOpenHashSets, all hash by identity,
    // so they're saved, listed by /data, sent and looked at in an order that differs from run to
    // run (CAL-602). Its constructor makes them as fastutil's linked kinds instead, which keep the
    // order they came: the instances in the order they were made, and each set's in the order
    // each first changed since it was cleared, as Calcite keeps them. The classes are named in
    // AttributeMap's own code, so the game's loader finds them.
    private static byte[] attributes(ClassFile cf, byte[] bytes) {
        java.util.Map<String, String> linked = java.util.Map.of(
                "it/unimi/dsi/fastutil/objects/Object2ObjectOpenHashMap", "it/unimi/dsi/fastutil/objects/Object2ObjectLinkedOpenHashMap",
                "it/unimi/dsi/fastutil/objects/ObjectOpenHashSet", "it/unimi/dsi/fastutil/objects/ObjectLinkedOpenHashSet");
        int[] made = {0};
        int[] built = {0};
        CodeTransform swap = (b, e) -> {
            if (e instanceof java.lang.classfile.instruction.NewObjectInstruction n
                    && linked.containsKey(n.className().asInternalName())) {
                b.new_(ClassDesc.ofInternalName(linked.get(n.className().asInternalName())));
                made[0]++;
                return;
            }
            if (e instanceof InvokeInstruction i && i.opcode() == Opcode.INVOKESPECIAL && i.name().equalsString("<init>")
                    && linked.containsKey(i.owner().asInternalName())) {
                b.invokespecial(ClassDesc.ofInternalName(linked.get(i.owner().asInternalName())), "<init>", i.typeSymbol());
                built[0]++;
                return;
            }
            b.with(e);
        };
        byte[] out = cf.transformClass(cf.parse(bytes), ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString("<init>"), swap));
        if (made[0] != 3 || built[0] != 3) {
            throw new IllegalStateException("AttributeMap's constructor makes " + made[0] + " open hash collections and builds "
                    + built[0] + ", not 3");
        }
        return out;
    }

    // Each of Raid's constructors' RandomSource.create(), its random field's, is Levels.raid()
    // instead, so its bar's UUID and its wave spots are drawn as Calcite draws them (CAL-167).
    private static byte[] raid(ClassFile cf, byte[] bytes) {
        ClassDesc source = ClassDesc.of("net.minecraft.util.RandomSource");
        MethodTypeDesc none = MethodTypeDesc.of(source);
        int[] hooked = {0};
        CodeTransform swap = (b, e) -> {
            if (e instanceof InvokeInstruction i && i.opcode() == Opcode.INVOKESTATIC && i.owner().asSymbol().equals(source)
                    && i.name().equalsString("create") && i.typeSymbol().parameterCount() == 0) {
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Levels"), "raid", none);
                hooked[0]++;
                return;
            }
            b.with(e);
        };
        byte[] out = cf.transformClass(cf.parse(bytes), ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString("<init>"), swap));
        if (hooked[0] != 2) {
            throw new IllegalStateException("Raid's constructors call RandomSource.create " + hooked[0] + " times, not twice");
        }
        return out;
    }

    // WorldGenRegion.addFreshEntity hands the entity to Entities.generated as it starts, before its
    // chunk saves it, so a crystal a spike adds has its UUID drawn by where it is (CAL-260).
    private static byte[] region(ClassFile cf, byte[] bytes) {
        MethodTypeDesc withOne = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object);
        int[] hooked = {0};
        CodeTransform hand = new CodeTransform() {
            @Override
            public void atStart(CodeBuilder b) {
                b.aload(1);
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Entities"), "generated", withOne);
                hooked[0]++;
            }

            @Override
            public void accept(CodeBuilder b, CodeElement e) {
                b.with(e);
            }
        };
        byte[] out = cf.transformClass(cf.parse(bytes), ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString("addFreshEntity") && m.methodType().stringValue().equals("(Lnet/minecraft/world/entity/Entity;)Z"), hand));
        if (hooked[0] != 1) {
            throw new IllegalStateException("WorldGenRegion has " + hooked[0] + " addFreshEntity methods, not 1");
        }
        return out;
    }

    // The clock ChunkMap saves chunks by, as it saves those changed in play, saveChunksEagerly,
    // and at an autosave, saveAllChunks(false), each Util.getMillis(), is Levels.saveMillis(this)
    // instead, the game time's 50 a tick, and whether the tick has time left to save more,
    // haveTime, is true, so it saves the same chunks at the same ticks from run to run, as
    // Calcite does (CAL-261). So is whether fewer than 128 writes are still in flight on the IO
    // worker, activeChunkWrites.get() < 128, which saveChunksEagerly reads as 0: vanilla's eager
    // saves are 20 a tick by the game time, not as many as its IO thread has finished, whose
    // backlog set which tick a chunk's first eager save came at, and so, through its 10-second
    // wait, nextChunkSaveTime, the ticks of its later ones (CAL-1276). And a chunk marked unsaved,
    // setChunkUnsaved, joins the eager queue only as the next eager save starts, Levels.eagerSoon
    // and eagerJoin, those marked since the last one by their z, then their x: chunks made full in
    // one tick are marked in the order vanilla's worker threads finished them, which changes from
    // run to run, so the queue's order did, and with it which tick each chunk's saves came at
    // (CAL-1292).
    private static byte[] chunks(ClassFile cf, byte[] bytes) {
        ClassDesc util = ClassDesc.of("net.minecraft.util.Util");
        ClassDesc supplier = ClassDesc.of("java.util.function.BooleanSupplier");
        ClassDesc atomic = ClassDesc.of("java.util.concurrent.atomic.AtomicInteger");
        ClassDesc longSet = ClassDesc.of("it.unimi.dsi.fastutil.longs.LongSet");
        ClassDesc levels = ClassDesc.of("calcite.rig.vanilla.agent.Levels");
        MethodTypeDesc withMap = MethodTypeDesc.of(ConstantDescs.CD_long, ConstantDescs.CD_Object);
        int[] clocks = {0};
        int[] times = {0};
        int[] writes = {0};
        int[] marks = {0};
        int[] joins = {0};
        ClassTransform each = (cb, ce) -> {
            if (ce instanceof MethodModel m && m.methodName().equalsString("setChunkUnsaved")) {
                CodeTransform soon = (b, e) -> {
                    if (e instanceof InvokeInstruction i && i.owner().asSymbol().equals(longSet) && i.name().equalsString("add")) {
                        b.invokestatic(levels, "eagerSoon", MethodTypeDesc.of(ConstantDescs.CD_boolean, longSet, ConstantDescs.CD_long));
                        marks[0]++;
                        return;
                    }
                    b.with(e);
                };
                cb.transformMethod(m, MethodTransform.transformingCode(soon));
                return;
            }
            if (!(ce instanceof MethodModel m) || !(m.methodName().equalsString("saveChunksEagerly")
                    || m.methodName().equalsString("saveAllChunks"))) {
                cb.with(ce);
                return;
            }
            boolean eager = m.methodName().equalsString("saveChunksEagerly");
            CodeTransform swap = (b, e) -> {
                if (e instanceof InvokeInstruction i && i.opcode() == Opcode.INVOKESTATIC && i.owner().asSymbol().equals(util)
                        && i.name().equalsString("getMillis")) {
                    b.aload(0);
                    b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Levels"), "saveMillis", withMap);
                    clocks[0]++;
                    return;
                }
                if (eager && e instanceof InvokeInstruction i && i.owner().asSymbol().equals(supplier)
                        && i.name().equalsString("getAsBoolean")) {
                    b.pop();
                    b.iconst_1();
                    times[0]++;
                    return;
                }
                if (eager && e instanceof InvokeInstruction i && i.owner().asSymbol().equals(atomic)
                        && i.name().equalsString("get")) {
                    b.pop();
                    b.iconst_0();
                    writes[0]++;
                    return;
                }
                b.with(e);
            };
            // The eager save first takes in the chunks marked since the last (CAL-1292).
            CodeTransform withJoin = !eager ? swap : new CodeTransform() {
                @Override
                public void atStart(CodeBuilder b) {
                    b.aload(0);
                    b.getfield(ClassDesc.of("net.minecraft.server.level.ChunkMap"), "chunksToEagerlySave", longSet);
                    b.invokestatic(levels, "eagerJoin", MethodTypeDesc.of(ConstantDescs.CD_void, longSet));
                    joins[0]++;
                }

                @Override
                public void accept(CodeBuilder b, CodeElement e) {
                    swap.accept(b, e);
                }
            };
            cb.transformMethod(m, MethodTransform.transformingCode(withJoin));
        };
        byte[] out = cf.transformClass(cf.parse(bytes), each);
        if (clocks[0] != 2 || times[0] != 1 || writes[0] != 1 || marks[0] != 1 || joins[0] != 1) {
            throw new IllegalStateException("ChunkMap's saves call Util.getMillis " + clocks[0] + " times, not twice, haveTime "
                    + times[0] + " times, not once, and activeChunkWrites.get " + writes[0] + " times, not once; setChunkUnsaved adds to the queue "
                    + marks[0] + " times, not once, and saveChunksEagerly starts " + joins[0] + " times, not once");
        }
        return out;
    }

    // Whether the server has time left before its next tick, haveTime, is true where it decides
    // whether to run a task the packets or the levels' chunks queued, shouldRun and
    // pollTaskInternal, so runAllTasks, as each tick ends, runs every task queued by then however
    // far behind the server's clock is, as it does when it isn't (CAL-313). Behind, vanilla leaves
    // a task of this tick for when there's time, or 3 ticks on, so a command or a chunk the bot's
    // machine was too busy to have in time landed a tick or more late; Calcite takes in all it's
    // given before each tick. The wait for the next tick still goes by the clock.
    //
    // With `gate`, waitUntilNextTick hands the server to Gate.await as it returns, which holds the
    // next tick till the players' clients have said they've read the time packets and chunk
    // batches' ends they were sent (CAL-539, CAL-501). With `unpaced` too, as it starts it hands
    // the server to Gate.ticked, which tells each player the tick's done, and to Gate.cut, and
    // where that cuts the wait short, the next tick's time is now, so it waits for nothing, as a
    // server behind its clock doesn't; as it returns, after the gate and the settling, Gate.synced
    // has the next tick wait for the bot to have read what was sent between ticks, and the next
    // tick's time is from then (CAL-1229).
    //
    // And before the server's thread parks as it waits for the next tick, waitForTasks, it waits
    // for the levels' worldgen and light workers to have nothing left to run, while there's time,
    // then polls again where light has work it hasn't been handed, settleWorkers (CAL-312): a
    // chunk's LIGHT step, which a worldgen worker runs, queues light's work, which only a
    // pollTask's tryScheduleUpdate hands over, so where the worker queued it after the thread's
    // last pollTask it waited for the next tick, and where before, it was lit in the wait. The
    // workers now always win that race, as on an idle machine. The wait goes on past the next
    // tick's time till all the levels' chunk work is done, the player ticket throttler's, the
    // main-thread tasks' and the IO reads' too, and, after the gate, waitUntilNextTick hands the
    // server to Agent.settled as it returns, which waits for it as well, for a server behind its
    // clock, which doesn't park (CAL-541).
    private static byte[] server(ClassFile cf, byte[] bytes) {
        ClassDesc owner = ClassDesc.ofInternalName(SERVER);
        MethodTypeDesc withOne = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object);
        int[] swapped = {0};
        int[] gated = {0};
        int[] cut = {0};
        int[] settled = {0};
        MethodTypeDesc settle = MethodTypeDesc.of(ConstantDescs.CD_boolean, ConstantDescs.CD_Object);
        ClassTransform each = (cb, ce) -> {
            if (ce instanceof MethodModel w && w.methodName().equalsString("waitForTasks") && w.methodType().equalsString("()V")) {
                CodeTransform first = new CodeTransform() {
                    @Override
                    public void atStart(CodeBuilder b) {
                        java.lang.classfile.Label park = b.newLabel();
                        b.aload(0);
                        b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Agent"), "settleWorkers", settle);
                        b.ifeq(park);
                        b.return_();
                        b.labelBinding(park);
                        settled[0]++;
                    }

                    @Override
                    public void accept(CodeBuilder b, CodeElement e) {
                        b.with(e);
                    }
                };
                cb.transformMethod(w, MethodTransform.transformingCode(first));
                return;
            }
            if (ce instanceof MethodModel m && m.methodName().equalsString("waitUntilNextTick") && m.methodType().equalsString("()V")) {
                ClassDesc gateClass = ClassDesc.of("calcite.rig.vanilla.agent.Gate");
                ClassDesc util = ClassDesc.of("net.minecraft.util.Util");
                MethodTypeDesc nanos = MethodTypeDesc.of(ConstantDescs.CD_long);
                CodeTransform gate = new CodeTransform() {
                    @Override
                    public void atStart(CodeBuilder b) {
                        // With `unpaced`, the players told the tick's done, then the next tick's
                        // time made now where the wait's cut short, so `managedBlock` waits for
                        // nothing (CAL-1229).
                        java.lang.classfile.Label paced = b.newLabel();
                        b.aload(0);
                        b.invokestatic(gateClass, "ticked", withOne);
                        b.aload(0);
                        b.invokestatic(gateClass, "cut", settle);
                        b.ifeq(paced);
                        b.aload(0);
                        b.invokestatic(util, "getNanos", nanos);
                        b.putfield(owner, "nextTickTimeNanos", ConstantDescs.CD_long);
                        b.aload(0);
                        b.invokestatic(util, "getNanos", nanos);
                        b.putfield(owner, "delayedTasksMaxNextTickTimeNanos", ConstantDescs.CD_long);
                        b.labelBinding(paced);
                        cut[0]++;
                    }

                    @Override
                    public void accept(CodeBuilder b, CodeElement e) {
                        if (e instanceof ReturnInstruction) {
                            b.aload(0);
                            b.invokestatic(gateClass, "await", withOne);
                            b.aload(0);
                            b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Agent"), "settled", withOne);
                            // With `unpaced`, what was sent between ticks is followed by a sync,
                            // which the next tick waits for the bot to have read (CAL-1229).
                            b.aload(0);
                            b.invokestatic(gateClass, "synced", withOne);
                            // A cut wait's next tick is a tick's time from when it starts, as a
                            // server on its clock has it, so `haveTime` gives it as long
                            // (CAL-1229).
                            java.lang.classfile.Label kept = b.newLabel();
                            b.invokestatic(gateClass, "wasCut", MethodTypeDesc.of(ConstantDescs.CD_boolean));
                            b.ifeq(kept);
                            b.aload(0);
                            b.invokestatic(util, "getNanos", nanos);
                            b.putfield(owner, "nextTickTimeNanos", ConstantDescs.CD_long);
                            b.labelBinding(kept);
                            gated[0]++;
                        }
                        b.with(e);
                    }
                };
                cb.transformMethod(m, MethodTransform.transformingCode(gate));
                return;
            }
            if (!(ce instanceof MethodModel m) || !(m.methodName().equalsString("shouldRun")
                    || m.methodName().equalsString("pollTaskInternal"))) {
                cb.with(ce);
                return;
            }
            CodeTransform swap = (b, e) -> {
                if (e instanceof InvokeInstruction i && i.owner().asSymbol().equals(owner) && i.name().equalsString("haveTime")) {
                    b.pop();
                    b.iconst_1();
                    swapped[0]++;
                    return;
                }
                b.with(e);
            };
            cb.transformMethod(m, MethodTransform.transformingCode(swap));
        };
        byte[] out = cf.transformClass(cf.parse(bytes), each);
        if (swapped[0] != 2) {
            throw new IllegalStateException("MinecraftServer's shouldRun and pollTaskInternal call haveTime " + swapped[0] + " times, not twice");
        }
        if (gated[0] != 1 || cut[0] != 1) {
            throw new IllegalStateException("MinecraftServer's waitUntilNextTick returns in " + gated[0] + " places, not one, or starts "
                    + cut[0] + " times");
        }
        if (settled[0] != 1) {
            throw new IllegalStateException("MinecraftServer has " + settled[0] + " waitForTasks, not one");
        }
        return out;
    }

    // IOWorker's loadAsync and scanChunk hand the future each returns to Agent.reading (CAL-541),
    // which counts the reads not yet done, as settle waits for them; its writes, which change
    // nothing the server reads back but through its pending writes, aren't waited for.
    private static byte[] io(ClassFile cf, byte[] bytes) {
        ClassDesc future = ClassDesc.of("java.util.concurrent.CompletableFuture");
        MethodTypeDesc hand = MethodTypeDesc.of(future, future);
        int[] hooked = {0};
        ClassTransform each = (cb, ce) -> {
            if (!(ce instanceof MethodModel m) || !(m.methodName().equalsString("loadAsync") || m.methodName().equalsString("scanChunk"))) {
                cb.with(ce);
                return;
            }
            CodeTransform last = (b, e) -> {
                if (e instanceof ReturnInstruction) {
                    b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Agent"), "reading", hand);
                    hooked[0]++;
                }
                b.with(e);
            };
            cb.transformMethod(m, MethodTransform.transformingCode(last));
        };
        byte[] out = cf.transformClass(cf.parse(bytes), each);
        if (hooked[0] != 2) {
            throw new IllegalStateException("IOWorker's loadAsync and scanChunk return " + hooked[0] + " times, not twice");
        }
        return out;
    }

    // The IO workers' reads not yet done (CAL-541).
    private static final java.util.concurrent.atomic.AtomicInteger READS = new java.util.concurrent.atomic.AtomicInteger();

    /** Counts the IO read {@code future} till it's done (CAL-541), and hands it back. */
    public static <T> java.util.concurrent.CompletableFuture<T> reading(java.util.concurrent.CompletableFuture<T> future) {
        READS.incrementAndGet();
        future.whenComplete((v, t) -> READS.decrementAndGet());
        return future;
    }

    // TracingExecutor.forName hands the executor it gives and the name to Agent.named as it
    // returns (CAL-719), which counts the tasks of a chunk's steps it's handed till each is done,
    // as settle waits for them.
    private static byte[] tracing(ClassFile cf, byte[] bytes) {
        MethodTypeDesc naming = MethodTypeDesc.of(ConstantDescs.CD_Object, ConstantDescs.CD_Object, ConstantDescs.CD_Object);
        ClassDesc executor = ClassDesc.of("java.util.concurrent.Executor");
        int[] hooked = {0};
        ClassTransform each = (cb, ce) -> {
            if (!(ce instanceof MethodModel m) || !m.methodName().equalsString("forName")
                    || !m.methodType().equalsString("(Ljava/lang/String;)Ljava/util/concurrent/Executor;")) {
                cb.with(ce);
                return;
            }
            CodeTransform last = (b, e) -> {
                if (e instanceof ReturnInstruction) {
                    b.aload(1);
                    b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Agent"), "named", naming);
                    b.checkcast(executor);
                    hooked[0]++;
                }
                b.with(e);
            };
            cb.transformMethod(m, MethodTransform.transformingCode(last));
        };
        byte[] out = cf.transformClass(cf.parse(bytes), each);
        if (hooked[0] == 0) {
            throw new IllegalStateException("TracingExecutor's forName has no return");
        }
        return out;
    }

    // The tasks of a chunk's steps on the shared background workers not yet done (CAL-719).
    private static final java.util.concurrent.atomic.AtomicInteger STEPPING = new java.util.concurrent.atomic.AtomicInteger();

    // The names of the tasks a chunk's generation or load hands the shared background workers,
    // Util.backgroundExecutor(), and not the worldgen dispatcher's executor, which waits for them
    // without running: its BIOMES and NOISE steps' work, createBiomes and buildTerrain, and the
    // parsing of what an IO read gave, parseChunk, upgradeChunk and parseSection (CAL-719).
    private static final java.util.Set<String> STEP_TASKS = java.util.Set.of(
            "createNoiseBiomes", "createBiomes", "createStructures", "buildTerrain", "parseChunk", "upgradeChunk", "parseSection");

    /**
     * The executor {@code TracingExecutor.forName} gives for {@code name}, which, where that's one
     * of a chunk's steps' tasks, counts each task it's handed till it and what it completes have
     * run (CAL-719): the chunk's generation task is handed back to the worldgen dispatcher as the
     * step's future completes, in that run, so the count goes down only once the dispatcher has it.
     */
    public static Object named(Object executor, Object name) {
        if (!STEP_TASKS.contains((String) name)) {
            return executor;
        }
        java.util.concurrent.Executor to = (java.util.concurrent.Executor) executor;
        return (java.util.concurrent.Executor) command -> {
            STEPPING.incrementAndGet();
            try {
                to.execute(() -> {
                    try {
                        command.run();
                    } finally {
                        STEPPING.decrementAndGet();
                    }
                });
            } catch (RuntimeException e) {
                STEPPING.decrementAndGet();
                throw e;
            }
        };
    }

    // How long the wait for the levels' chunk work to settle goes on at most, so a server whose
    // work never ends still ticks (CAL-541); once a wait's reached it, the rest wait 50 ms at most,
    // so a session doesn't take that long a tick. 15 s, under the bot's 20 s for a step: with the
    // rig's batches filling the machine, `chunk-spawns`' worldgen after its teleport took over the
    // 5 s it was, and its chunks came to tick a tick late (CAL-1028).
    private static final long SETTLE_CAP_NANOS = 15_000_000_000L;
    private static final long SETTLE_CAPPED_NANOS = 50_000_000L;

    // Whether a wait's reached the cap, which is told once.
    private static boolean capped = false;

    /**
     * As the server's thread is about to park waiting for its next tick (CAL-312, CAL-541): it
     * polls, as {@code pollTask} does, and waits for the levels' chunk work to settle, {@link #settle}.
     * Outside that wait, where a tick's {@code managedBlock} waits, it does nothing. Whether the
     * thread is to poll again rather than park, which once it's settled it isn't.
     */
    public static boolean settleWorkers(Object server) {
        try {
            Class<?> mc = Class.forName("net.minecraft.server.MinecraftServer", false, server.getClass().getClassLoader());
            if (!(boolean) Lights.field(mc, "waitingForNextTick").get(server)) {
                return false;
            }
            settle(server);
            return false;
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("agent: settling the workers before the server waits", e);
        }
    }

    /**
     * As the wait for the next tick ends, after the gate (CAL-541): a server behind its clock never
     * parks in its wait, so its chunk work settles here; one that parked settled it then, and this
     * finds nothing left.
     */
    public static void settled(Object server) {
        try {
            settle(server);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("agent: settling the workers as the wait ends", e);
        }
    }

    // Polls the server's tasks and its levels' chunk sources, and waits for their chunk work, till
    // none is left, however long past the next tick's time that takes, or the cap's reached
    // (CAL-541). The work is every level's worldgen dispatcher and the workers it hands its tasks
    // to, and the tasks of chunks' steps on the shared background workers, STEPPING, whose ends
    // hand their generation back to the dispatcher (CAL-719); its light engine, as Lights.busy waits for a batch, scheduled or with work
    // tryScheduleUpdate hasn't handed over; its player ticket throttler, whose release goes from the
    // main thread to its dispatcher on the shared workers and back; its chunk source's main-thread
    // tasks; its entity deserializer; and every IO worker's reads, reading, not its writes, which
    // would only slow the server's wall clock, which its keep-alives go by; then its holders'
    // generation tasks, and all of it read again, as busy reads one part at a time (CAL-1349).
    // Vanilla's own timing has a join's tickets come through the throttler a few a tick while the
    // workers are busy loading the spawn ticket's holders, so its chunks came to tick 8 to 13
    // ticks after the join, a different tick each run; Calcite takes in all its chunk work before
    // each tick, and so now does the rig's vanilla, as on a machine with time to spare. It doesn't
    // change what vanilla does, only when its workers finish.
    private static void settle(Object server) throws ReflectiveOperationException {
        ClassLoader from = server.getClass().getClassLoader();
        Class<?> mc = Class.forName("net.minecraft.server.MinecraftServer", false, from);
        java.lang.reflect.Method poll = mc.getDeclaredMethod("pollTask");
        poll.setAccessible(true);
        java.util.List<Object> levels = new java.util.ArrayList<>();
        for (Object level : (Iterable<?>) mc.getMethod("getAllLevels").invoke(server)) {
            levels.add(level);
        }
        long start = System.nanoTime();
        long cap = capped ? SETTLE_CAPPED_NANOS : SETTLE_CAP_NANOS;
        while (true) {
            boolean ran = (boolean) poll.invoke(server);
            String left = ran ? "" : busy(levels, from, true);
            if (left == null) {
                // The full steps held till now are queued in Calcite's order, and what they set
                // going settles in turn (CAL-1313).
                if (Fulls.release()) {
                    continue;
                }
                // busy reads each part of the chunk work in turn, so work that went from a part
                // not yet read to one read idle a moment before went unseen: a step ending on
                // light's thread or a background worker's hands its chunk's generation back to
                // the worldgen dispatcher, whose next layer hands light a neighbour's step, which
                // only a poll runs, and the chunk came to be full in the next tick (CAL-1349).
                // So it isn't done while a holder has a generation task, and is read again.
                left = generating(levels, from);
                if (left == null) {
                    left = busy(levels, from, true);
                }
                if (left == null) {
                    return;
                }
            }
            // And so are they where all but the player ticket throttler has settled, as its tasks
            // wait for their chunks to tick their entities, which waits for the chunks about them
            // to be full: a player's arrival comes in its waves, each made full in that order.
            if (!ran && Fulls.holding() && busy(levels, from, false) == null) {
                Fulls.release();
                continue;
            }
            if (System.nanoTime() - start >= cap) {
                if (!capped) {
                    capped = true;
                    System.err.println("agent: the levels' chunk work didn't settle in " + cap / 1_000_000L + " ms, " + left
                            + " still busy; from now on the server waits " + SETTLE_CAPPED_NANOS / 1_000_000L + " ms for it at most");
                }
                // Nor is any full step held past it.
                Fulls.release();
                return;
            }
            if (!ran) {
                java.util.concurrent.locks.LockSupport.parkNanos(20_000L);
            }
        }
    }

    // What chunk work any of the levels has left, as settle waits for it, or null where none (CAL-541);
    // the player ticket throttler's only `withThrottler` (CAL-1313).
    private static String busy(java.util.List<Object> levels, ClassLoader from, boolean withThrottler) throws ReflectiveOperationException {
        Class<?> levelClass = Class.forName("net.minecraft.server.level.ServerLevel", false, from);
        Class<?> sourceClass = Class.forName("net.minecraft.server.level.ServerChunkCache", false, from);
        Class<?> chunkMapClass = Class.forName("net.minecraft.server.level.ChunkMap", false, from);
        Class<?> distanceClass = Class.forName("net.minecraft.server.level.DistanceManager", false, from);
        Class<?> dispatcherClass = Class.forName("net.minecraft.server.level.ChunkTaskDispatcher", false, from);
        Class<?> engineClass = Class.forName("net.minecraft.server.level.ThreadedLevelLightEngine", false, from);
        Class<?> loopClass = Class.forName("net.minecraft.util.thread.BlockableEventLoop", false, from);
        Class<?> managerClass = Class.forName("net.minecraft.world.level.entity.PersistentEntitySectionManager", false, from);
        Class<?> entityStorageClass = Class.forName("net.minecraft.world.level.chunk.storage.EntityStorage", false, from);
        for (Object level : levels) {
            Object source = level.getClass().getMethod("getChunkSource").invoke(level);
            Object map = source.getClass().getField("chunkMap").get(source);
            if (dispatching(dispatcherClass, Lights.field(chunkMapClass, "worldgenTaskDispatcher").get(map))) {
                return "the worldgen dispatcher";
            }
            Object engine = Lights.field(chunkMapClass, "lightEngine").get(map);
            if (Lights.busy(engine)
                    || ((java.util.concurrent.atomic.AtomicBoolean) Lights.field(engineClass, "scheduled").get(engine)).get()
                    || !((java.util.List<?>) Lights.field(engineClass, "lightTasks").get(engine)).isEmpty()
                    || (boolean) engine.getClass().getMethod("hasLightWork").invoke(engine)) {
                return "the light engine";
            }
            // The player ticket throttler hands its tasks to the main thread, not a consecutive
            // executor of its own, so only its dispatcher's looked at.
            Object throttler = Lights.field(distanceClass, "ticketDispatcher").get(Lights.field(chunkMapClass, "distanceManager").get(map));
            if (withThrottler && ((boolean) dispatcherClass.getMethod("hasWork").invoke(throttler)
                    || Lights.executing(Lights.field(dispatcherClass, "dispatcher").get(throttler)))) {
                return "the player ticket throttler";
            }
            Object main = Lights.field(sourceClass, "mainThreadProcessor").get(source);
            if ((int) loopClass.getMethod("getPendingTasksCount").invoke(main) > 0) {
                return "the chunk source's main-thread tasks";
            }
            Object entityStorage = Lights.field(managerClass, "permanentStorage").get(Lights.field(levelClass, "entityManager").get(level));
            if (entityStorageClass.isInstance(entityStorage)
                    && Lights.executing(Lights.field(entityStorageClass, "entityDeserializerQueue").get(entityStorage))) {
                return "the entity deserializer";
            }
        }
        // A chunk's BIOMES and NOISE steps run on the shared background workers while its
        // generation task waits, the dispatcher idle, so a join's outermost full chunks were
        // generated after the next tick began, a different tick each run (CAL-719, CAL-693).
        if (STEPPING.get() > 0) {
            return "a chunk step on the background workers";
        }
        if (READS.get() > 0) {
            return "an IO read";
        }
        return null;
    }

    // GenerationChunkHolder.task, the holder's generation task, from when its generation is
    // scheduled till the task's reached its status or been replaced (CAL-1349).
    private static java.lang.reflect.Field generationTask;

    // Whether any of the levels' holders has a generation task, or null where none (CAL-1349).
    private static String generating(java.util.List<Object> levels, ClassLoader from) throws ReflectiveOperationException {
        Class<?> chunkMapClass = Class.forName("net.minecraft.server.level.ChunkMap", false, from);
        if (generationTask == null) {
            generationTask = Lights.field(Class.forName("net.minecraft.server.level.GenerationChunkHolder", false, from), "task");
        }
        java.lang.reflect.Field updating = Lights.field(chunkMapClass, "updatingChunkMap");
        for (Object level : levels) {
            Object source = level.getClass().getMethod("getChunkSource").invoke(level);
            Object map = source.getClass().getField("chunkMap").get(source);
            for (Object holder : ((java.util.Map<?, ?>) updating.get(map)).values()) {
                if (((java.util.concurrent.atomic.AtomicReference<?>) generationTask.get(holder)).get() != null) {
                    return "a chunk's generation task";
                }
            }
        }
        return null;
    }


    // Whether the ChunkTaskDispatcher `d` has work, or its dispatcher or the executor it hands its
    // tasks to is running.
    private static boolean dispatching(Class<?> dispatcherClass, Object d) throws ReflectiveOperationException {
        return (boolean) dispatcherClass.getMethod("hasWork").invoke(d)
                || Lights.executing(Lights.field(dispatcherClass, "dispatcher").get(d))
                || Lights.executing(Lights.field(dispatcherClass, "executor").get(d));
    }

    // DistanceManager keeps the holders whose levels a distance update changed,
    // chunksToUpdateFutures, in a ReferenceLinkedOpenHashSet, so runAllUpdates updates their
    // futures in the order the update reached them, LoadingChunkTracker.setLevel's, as Calcite
    // takes them (D177), where vanilla's ReferenceOpenHashSet iterates by identity hash, different
    // every run (CAL-1346). A holder's entity ticking future registers on the FULL futures of its
    // 5×5 as its update makes it entity ticking, ChunkMap.prepareEntityTickingChunk, and those
    // registered on the one whose completion finishes them complete last registered first,
    // CompletableFuture.postComplete, so the order their chunks tick their entities in turned on
    // those hashes.
    private static byte[] distance(ClassFile cf, byte[] bytes) {
        ClassDesc plain = ClassDesc.of("it.unimi.dsi.fastutil.objects.ReferenceOpenHashSet");
        ClassDesc linked = ClassDesc.of("it.unimi.dsi.fastutil.objects.ReferenceLinkedOpenHashSet");
        int[] made = {0};
        int[] built = {0};
        CodeTransform swap = (b, e) -> {
            if (e instanceof NewObjectInstruction n && n.className().asSymbol().equals(plain)) {
                b.new_(linked);
                made[0]++;
            } else if (e instanceof InvokeInstruction i && i.opcode() == Opcode.INVOKESPECIAL && i.name().equalsString("<init>")
                    && i.owner().asSymbol().equals(plain)) {
                b.invokespecial(linked, "<init>", MethodTypeDesc.of(ConstantDescs.CD_void));
                built[0]++;
            } else {
                b.with(e);
            }
        };
        ClassTransform each = (cb, ce) -> {
            if (ce instanceof MethodModel m && m.methodName().equalsString("<init>")) {
                cb.transformMethod(m, MethodTransform.transformingCode(swap));
            } else {
                cb.with(ce);
            }
        };
        byte[] out = cf.transformClass(cf.parse(bytes), each);
        if (made[0] != 1 || built[0] != 1) {
            throw new IllegalStateException("DistanceManager's constructor makes " + made[0] + " ReferenceOpenHashSets and builds "
                    + built[0] + ", not one: chunksToUpdateFutures");
        }
        return out;
    }

    // ServerCommonPacketListenerImpl.send(Packet, ChannelFutureListener), which every packet a
    // listener sends goes through, hands the listener and the packet to Gate.sent as it starts
    // (CAL-539).
    // CriterionProgress.grant takes when it's obtained from Gate.obtained, not Instant.now: with
    // `unpaced`, from the game time, a tick's 50 ms, so both servers write the same seconds and
    // order the same after a `/reload`, which sorts by them (D572), where their wall clocks no
    // longer keep the game's time; without, the wall clock as before (CAL-1229).
    private static byte[] criterion(ClassFile cf, byte[] bytes) {
        ClassDesc instant = ClassDesc.of("java.time.Instant");
        int[] swapped = {0};
        CodeTransform swap = (b, e) -> {
            if (e instanceof InvokeInstruction i && i.opcode() == Opcode.INVOKESTATIC && i.owner().asSymbol().equals(instant)
                    && i.name().equalsString("now")) {
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Gate"), "obtained", MethodTypeDesc.of(instant));
                swapped[0]++;
                return;
            }
            b.with(e);
        };
        byte[] out = cf.transformClass(cf.parse(bytes), ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString("grant") && m.methodType().equalsString("()V"), swap));
        if (swapped[0] != 1) {
            throw new IllegalStateException("CriterionProgress's grant calls Instant.now " + swapped[0] + " times, not once");
        }
        return out;
    }

    private static byte[] common(ClassFile cf, byte[] bytes) {
        return handing(cf, bytes, "send", "(Lnet/minecraft/network/protocol/Packet;Lio/netty/channel/ChannelFutureListener;)V",
                "sent", "ServerCommonPacketListenerImpl's send");
    }

    // ServerGamePacketListenerImpl.handleCustomPayload, which does nothing, hands the listener and
    // the packet to Gate.payload as it starts, on the connection's thread, as it's read (CAL-539).
    private static byte[] game(ClassFile cf, byte[] bytes) {
        return handing(cf, bytes, "handleCustomPayload", "(Lnet/minecraft/network/protocol/common/ServerboundCustomPayloadPacket;)V",
                "payload", "ServerGamePacketListenerImpl's handleCustomPayload");
    }

    // The one method `name` of type `type` hands `this` and its first argument to Gate's `hook` as
    // it starts.
    private static byte[] handing(ClassFile cf, byte[] bytes, String name, String type, String hook, String what) {
        MethodTypeDesc withTwo = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object, ConstantDescs.CD_Object);
        int[] hooked = {0};
        CodeTransform hand = new CodeTransform() {
            @Override
            public void atStart(CodeBuilder b) {
                b.aload(0);
                b.aload(1);
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Gate"), hook, withTwo);
                hooked[0]++;
            }

            @Override
            public void accept(CodeBuilder b, CodeElement e) {
                b.with(e);
            }
        };
        byte[] out = cf.transformClass(cf.parse(bytes), ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString(name) && m.methodType().equalsString(type), hand));
        if (hooked[0] != 1) {
            throw new IllegalStateException(what + " was found " + hooked[0] + " times, not once");
        }
        return out;
    }

    // ThreadedLevelLightEngine's addTask, the one every task it's handed goes through, hands the
    // engine to Lights.handed as it returns, and runUpdate to Lights.running as it starts and to
    // Lights.ran as it returns; initializeLight and lightChunk hand the engine, the chunk, whether
    // it's lighted and their name to Lights.stepping as they start (CAL-546).
    private static byte[] light(ClassFile cf, byte[] bytes) {
        MethodTypeDesc withOne = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object);
        MethodTypeDesc stepping = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object, ConstantDescs.CD_Object,
                ConstantDescs.CD_boolean, ConstantDescs.CD_String);
        ClassDesc lights = ClassDesc.of("calcite.rig.vanilla.agent.Lights");
        String adding = "(IILjava/util/function/IntSupplier;Lnet/minecraft/server/level/ThreadedLevelLightEngine$TaskType;Ljava/lang/Runnable;)V";
        String step = "(Lnet/minecraft/world/level/chunk/ChunkAccess;Z)Ljava/util/concurrent/CompletableFuture;";
        int[] handed = {0};
        int[] running = {0};
        int[] ran = {0};
        int[] stepped = {0};
        ClassTransform each = (cb, ce) -> {
            if (ce instanceof MethodModel m && (m.methodName().equalsString("initializeLight") || m.methodName().equalsString("lightChunk"))
                    && m.methodType().equalsString(step)) {
                String name = m.methodName().stringValue();
                CodeTransform tell = new CodeTransform() {
                    @Override
                    public void atStart(CodeBuilder b) {
                        b.aload(0);
                        b.aload(1);
                        b.iload(2);
                        b.ldc(name);
                        b.invokestatic(lights, "stepping", stepping);
                        stepped[0]++;
                    }

                    @Override
                    public void accept(CodeBuilder b, CodeElement e) {
                        b.with(e);
                    }
                };
                cb.transformMethod(m, MethodTransform.transformingCode(tell));
                return;
            }
            if (ce instanceof MethodModel m && m.methodName().equalsString("addTask") && m.methodType().equalsString(adding)) {
                CodeTransform hand = (b, e) -> {
                    if (e instanceof ReturnInstruction) {
                        b.aload(0);
                        b.invokestatic(lights, "handed", withOne);
                        handed[0]++;
                    }
                    b.with(e);
                };
                cb.transformMethod(m, MethodTransform.transformingCode(hand));
                return;
            }
            if (ce instanceof MethodModel m && m.methodName().equalsString("runUpdate") && m.methodType().equalsString("()V")) {
                CodeTransform run = new CodeTransform() {
                    @Override
                    public void atStart(CodeBuilder b) {
                        b.aload(0);
                        b.invokestatic(lights, "running", withOne);
                        running[0]++;
                    }

                    @Override
                    public void accept(CodeBuilder b, CodeElement e) {
                        if (e instanceof ReturnInstruction) {
                            b.aload(0);
                            b.invokestatic(lights, "ran", withOne);
                            ran[0]++;
                        }
                        b.with(e);
                    }
                };
                cb.transformMethod(m, MethodTransform.transformingCode(run));
                return;
            }
            cb.with(ce);
        };
        byte[] out = cf.transformClass(cf.parse(bytes), each);
        if (handed[0] != 1 || running[0] != 1 || ran[0] != 1 || stepped[0] != 2) {
            throw new IllegalStateException("ThreadedLevelLightEngine's addTask returns in " + handed[0] + " places, its runUpdate starts "
                    + running[0] + " times and returns in " + ran[0] + ", not once each, and it has " + stepped[0]
                    + " of initializeLight and lightChunk, not two");
        }
        return out;
    }

    // ChunkStatusTasks.initializeLight's chunk.initializeLightSources() is
    // Lights.initializing(chunk, context) instead, which hands the chunk its light engine first and
    // fills its sky light sources holding the chunk (CAL-546).
    private static byte[] steps(ClassFile cf, byte[] bytes) {
        ClassDesc access = ClassDesc.of("net.minecraft.world.level.chunk.ChunkAccess");
        MethodTypeDesc withTwo = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object, ConstantDescs.CD_Object);
        int[] hooked = {0};
        CodeTransform swap = (b, e) -> {
            if (e instanceof InvokeInstruction i && i.owner().asSymbol().equals(access) && i.name().equalsString("initializeLightSources")
                    && i.typeSymbol().parameterCount() == 0) {
                b.aload(0);
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Lights"), "initializing", withTwo);
                hooked[0]++;
                return;
            }
            b.with(e);
        };
        // generateFeatures calls Entities.decorating just before applyBiomeDecoration, and
        // Entities.decorated just after, so the mobs it places are known as the decoration's
        // (CAL-1299).
        ClassDesc generator = ClassDesc.of("net.minecraft.world.level.chunk.ChunkGenerator");
        ClassDesc entities = ClassDesc.of("calcite.rig.vanilla.agent.Entities");
        MethodTypeDesc none = MethodTypeDesc.of(ConstantDescs.CD_void);
        int[] decorates = {0};
        CodeTransform decorate = (b, e) -> {
            boolean call = e instanceof InvokeInstruction i && i.owner().asSymbol().equals(generator)
                    && i.name().equalsString("applyBiomeDecoration");
            if (call) {
                b.invokestatic(entities, "decorating", none);
            }
            b.with(e);
            if (call) {
                b.invokestatic(entities, "decorated", none);
                decorates[0]++;
            }
        };
        // full runs its step with Fulls.gate's executor, which holds it till the levels' chunk work
        // has settled, so the chunks made full between two ticks are, and their generation's
        // entities numbered, in Calcite's order, not as vanilla's workers finished them (CAL-1313).
        ClassDesc context = ClassDesc.of("net.minecraft.world.level.chunk.status.WorldGenContext");
        ClassDesc executor = ClassDesc.of("java.util.concurrent.Executor");
        int[] gated = {0};
        CodeTransform gate = (b, e) -> {
            b.with(e);
            if (e instanceof InvokeInstruction i && i.owner().asSymbol().equals(context) && i.name().equalsString("mainThreadExecutor")) {
                b.aload(0);
                b.aload(2);
                b.aload(3);
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Fulls"), "gate", MethodTypeDesc.of(executor, executor,
                        ConstantDescs.CD_Object, ConstantDescs.CD_Object, ConstantDescs.CD_Object));
                gated[0]++;
            }
        };
        // generateSpawn calls Entities.spawning just before spawnOriginalMobs, and
        // Entities.spawned just after, so DebugLevelSource's entities get deterministic UUIDs
        // from their block and type (CAL-1541).
        MethodTypeDesc withOne = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object);
        int[] spawns = {0};
        CodeTransform spawn = (b, e) -> {
            boolean call = e instanceof InvokeInstruction i && i.owner().asSymbol().equals(generator)
                    && i.name().equalsString("spawnOriginalMobs");
            if (call) {
                b.aload(0);
                b.invokestatic(entities, "spawning", withOne);
            }
            b.with(e);
            if (call) {
                b.invokestatic(entities, "spawned", none);
                spawns[0]++;
            }
        };
        ClassTransform both = (cb, ce) -> {
            if (ce instanceof MethodModel m && m.methodName().equalsString("initializeLight")) {
                cb.transformMethod(m, MethodTransform.transformingCode(swap));
            } else if (ce instanceof MethodModel m && m.methodName().equalsString("generateFeatures")) {
                cb.transformMethod(m, MethodTransform.transformingCode(decorate));
            } else if (ce instanceof MethodModel m && m.methodName().equalsString("generateSpawn")) {
                cb.transformMethod(m, MethodTransform.transformingCode(spawn));
            } else if (ce instanceof MethodModel m && m.methodName().equalsString("full") && m.flags().has(java.lang.reflect.AccessFlag.STATIC)
                    && m.methodTypeSymbol().parameterCount() == 4) {
                cb.transformMethod(m, MethodTransform.transformingCode(gate));
            } else {
                cb.with(ce);
            }
        };
        byte[] out = cf.transformClass(cf.parse(bytes), both);
        if (hooked[0] != 1) {
            throw new IllegalStateException("ChunkStatusTasks.initializeLight calls initializeLightSources " + hooked[0] + " times, not once");
        }
        if (decorates[0] != 1) {
            throw new IllegalStateException("ChunkStatusTasks.generateFeatures calls applyBiomeDecoration " + decorates[0] + " times, not once");
        }
        if (spawns[0] != 1) {
            throw new IllegalStateException("ChunkStatusTasks.generateSpawn calls spawnOriginalMobs " + spawns[0] + " times, not once");
        }
        if (gated[0] != 1) {
            throw new IllegalStateException("ChunkStatusTasks.full calls mainThreadExecutor " + gated[0] + " times, not once");
        }
        return out;
    }

    // BlockableEventLoop.managedBlock hands the loop to Fulls.blockingCounted after each change
    // to its blockingCount, going in and coming out, both ways out of its finally, so no full step
    // is held while the server's thread is blocked waiting, and those held are queued as it
    // starts to (CAL-1313).
    private static byte[] loop(ClassFile cf, byte[] bytes) {
        ClassDesc owner = ClassDesc.ofInternalName(LOOP);
        int[] counted = {0};
        CodeTransform count = (b, e) -> {
            b.with(e);
            if (e instanceof FieldInstruction f && f.opcode() == Opcode.PUTFIELD && f.owner().asSymbol().equals(owner)
                    && f.name().equalsString("blockingCount")) {
                b.aload(0);
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Fulls"), "blockingCounted",
                        MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_Object));
                counted[0]++;
            }
        };
        ClassTransform each = (cb, ce) -> {
            if (ce instanceof MethodModel m && m.methodName().equalsString("managedBlock")
                    && m.methodType().equalsString("(Ljava/util/function/BooleanSupplier;)V")) {
                cb.transformMethod(m, MethodTransform.transformingCode(count));
            } else {
                cb.with(ce);
            }
        };
        byte[] out = cf.transformClass(cf.parse(bytes), each);
        if (counted[0] != 3) {
            throw new IllegalStateException("BlockableEventLoop.managedBlock sets blockingCount " + counted[0]
                    + " times, not three: once going in and once on each way out of its finally");
        }
        return out;
    }

    // ProtoChunk.setBlockState tells light of a block, and of a section that starts or stops being
    // only air, where its status is INITIALIZE_LIGHT or later, or, by Lights.started, where it has
    // its light engine, as the INITIALIZE_LIGHT step has started; and its sky light sources'
    // update is Lights.update, which holds the chunk (CAL-546).
    private static byte[] proto(ClassFile cf, byte[] bytes) {
        ClassDesc proto = ClassDesc.ofInternalName(PROTO);
        ClassDesc status = ClassDesc.of("net.minecraft.world.level.chunk.status.ChunkStatus");
        ClassDesc sources = ClassDesc.of("net.minecraft.world.level.lighting.ChunkSkyLightSources");
        ClassDesc engine = ClassDesc.of("net.minecraft.world.level.lighting.LevelLightEngine");
        ClassDesc lights = ClassDesc.of("calcite.rig.vanilla.agent.Lights");
        MethodTypeDesc started = MethodTypeDesc.of(ConstantDescs.CD_boolean, ConstantDescs.CD_boolean, ConstantDescs.CD_Object);
        MethodTypeDesc update = MethodTypeDesc.of(ConstantDescs.CD_boolean, ConstantDescs.CD_Object, ConstantDescs.CD_Object,
                ConstantDescs.CD_int, ConstantDescs.CD_int, ConstantDescs.CD_int);
        int[] checked = {0};
        int[] updated = {0};
        CodeTransform swap = (b, e) -> {
            if (e instanceof InvokeInstruction i && i.owner().asSymbol().equals(sources) && i.name().equalsString("update")) {
                b.invokestatic(lights, "update", update);
                updated[0]++;
                return;
            }
            b.with(e);
            if (e instanceof InvokeInstruction i && i.owner().asSymbol().equals(status) && i.name().equalsString("isOrAfter")) {
                b.aload(0);
                b.getfield(proto, "lightEngine", engine);
                b.invokestatic(lights, "started", started);
                checked[0]++;
            }
        };
        byte[] out = cf.transformClass(cf.parse(bytes), ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString("setBlockState") && m.methodType().stringValue().startsWith("(Lnet/minecraft/core/BlockPos;"),
                swap));
        if (checked[0] != 1 || updated[0] != 1) {
            throw new IllegalStateException("ProtoChunk.setBlockState asks its status isOrAfter " + checked[0] + " times and updates its sky light sources "
                    + updated[0] + " times, not once each");
        }
        return out;
    }

    // LegacyRandomSource.next(int) hands each value it returns, itself and the bits to Tape.drew.
    private static byte[] legacy(ClassFile cf, byte[] bytes) {
        MethodTypeDesc drew = MethodTypeDesc.of(ConstantDescs.CD_void, ConstantDescs.CD_int, ConstantDescs.CD_Object, ConstantDescs.CD_int);
        CodeTransform hook = (b, e) -> {
            if (e instanceof ReturnInstruction) {
                b.dup();
                b.aload(0);
                b.iload(1);
                b.invokestatic(ClassDesc.of("calcite.rig.vanilla.agent.Tape"), "drew", drew);
            }
            b.with(e);
        };
        return cf.transformClass(cf.parse(bytes), ClassTransform.transformingMethodBodies(
                m -> m.methodName().equalsString("next") && m.methodType().equalsString("(I)I"), hook));
    }
}
