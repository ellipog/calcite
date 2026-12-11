package calcite.rig.vanilla.agent;

import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.WeakHashMap;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.util.Mth;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.animal.chicken.Chicken;
import net.minecraft.world.entity.boss.enderdragon.EndCrystal;
import net.minecraft.world.entity.vehicle.minecart.AbstractMinecart;
import net.minecraft.core.BlockPos;
import net.minecraft.world.level.chunk.status.WorldGenContext;
import net.minecraft.world.level.levelgen.DebugLevelSource;
import net.minecraft.world.level.levelgen.LegacyRandomSource;
import net.minecraft.world.level.levelgen.RandomSupport;

/**
 * What the agent does as each {@code Entity} is made (CAL-148): its random, which vanilla
 * seeds from the clock, is seeded with {@code mixStafford13(seed ^ id)}, as Calcite seeds an
 * entity's with {@code level-random-seed}, and its UUID drawn again from it, as the entity's
 * fields drew it, so an item's UUID, spin and motion are the same on both servers. It's loaded the
 * first time an entity's constructor calls it, so the game classes it names are loaded by then.
 *
 * <p>And as a brain's made for an entity, {@code Brain.Provider.makeBrain} (CAL-160): each
 * {@code ShufflingList} its behaviors make, a {@code RunOne}'s or another {@code GateBehavior}'s,
 * whose random vanilla makes unseeded, {@code RandomSource.create}, is seeded with
 * {@code mixStafford13(mixStafford13(seed ^ id) + k + 1)}, {@code k} counting the brain's lists
 * from 0 in the order they're made, as Calcite seeds its gates' from the entity's seed. Lists made
 * outside a brain keep vanilla's unseeded random.
 *
 * <p>And {@code InsideBrownianWalk}'s shuffle of the blocks around a mob, which vanilla draws from
 * {@code Collections}' own random, seeded from the clock, draws from a {@code java.util.Random} of
 * the mob's own, made as it first shuffles, seeded with {@code mixStafford13(mixStafford13(seed ^
 * id) + 1001)}, as Calcite seeds its (CAL-160).
 *
 * <p>And an end crystal a chunk's generation adds, as {@code EndSpikeFeature.placeSpike} adds a
 * spike's, {@code WorldGenRegion.addFreshEntity}, has its UUID drawn again, from
 * {@code mixStafford13(seed ^ ChunkPos.pack(x, z))} of the block it stands in, where its ID
 * comes from the count of IDs given off the server's thread in the order the worker threads
 * generate, {@link Levels#offThreadId} (CAL-558), as Calcite draws a generated crystal's
 * (CAL-260). So does a minecart one adds, as a mineshaft adds its chest minecarts, from
 * {@code mixStafford13(seed ^ BlockPos.asLong(x, y, z))} of the block it's made in (CAL-889).
 *
 * <p>And a mob a chunk's decoration places, a structure's or a jockey's mount its finalizing
 * makes, all made on a worker thread with a random seeded by an ID in the order the workers go, so
 * its UUID and what it draws of its own, a zombie's attributes, came out differently from run to
 * run (CAL-1299). As its place is set, {@code snapTo}, and before it's finalized, its random's
 * seeded again with {@link Decoration#seed} of its block, its type and how many of its type the
 * decoration placed in that block before, and its UUID drawn again from it, then a chicken's ticks
 * till it lays, as its constructor drew them. One that's never snapped, an end city's shulker, has
 * its UUID drawn from a new random of that seed as it's added. Calcite seeds its the same.
 */
public final class Entities {
    private static final ThreadLocal<Entity> BRAINING = new ThreadLocal<>();
    private static final ThreadLocal<int[]> LISTS = ThreadLocal.withInitial(() -> new int[1]);
    private static final Map<Entity, Random> SHUFFLES = new WeakHashMap<>();
    // The IDs of the mobs whose own randoms go on the tape, `mobtape=ID` (CAL-422).
    private static final Set<Integer> TAPED = new HashSet<>();
    // The chunk decoration this thread is running, `applyBiomeDecoration`, or none (CAL-1299).
    private static final ThreadLocal<Decoration> DECORATING = new ThreadLocal<>();
    // Whether this thread is running `DebugLevelSource.spawnOriginalMobs` (CAL-1541).
    private static final ThreadLocal<Boolean> DEBUG_SPAWNING = new ThreadLocal<>();

    // A mob type's count in a block, as a decoration's mobs are seeded by it.
    private record Placed(long at, int type) {
    }

    // What a chunk's decoration has seeded of its mobs: each mob seeded, and how many of each type
    // in each block.
    private static final class Decoration {
        private final Set<Mob> seeded = Collections.newSetFromMap(new IdentityHashMap<>());
        private final Map<Placed, Integer> counts = new HashMap<>();

        // The seed of `mob`, where it is: mixStafford13(mixStafford13(seed ^ BlockPos.asLong) +
        // (n << 32 | type)), its type's ID in the `entity_type` registry, `n` the mobs of its type
        // seeded in that block before it.
        private long seed(Mob mob) {
            long at = mob.blockPosition().asLong();
            int type = BuiltInRegistries.ENTITY_TYPE.getId(mob.getType());
            int n = counts.merge(new Placed(at, type), 1, Integer::sum) - 1;
            return RandomSupport.mixStafford13(RandomSupport.mixStafford13(Tape.seed() ^ at) + (((long) n << 32) | type));
        }
    }

    private Entities() {
    }

    /** A chunk's decoration starts on this thread, {@code applyBiomeDecoration} (CAL-1299). */
    public static void decorating() {
        DECORATING.set(new Decoration());
    }

    /** The decoration's done. */
    public static void decorated() {
        DECORATING.remove();
    }

    /** A chunk's spawn step starts on this thread, {@code spawnOriginalMobs} (CAL-1541). */
    public static void spawning(Object context) {
        if (((WorldGenContext) context).generator() instanceof DebugLevelSource) {
            DEBUG_SPAWNING.set(Boolean.TRUE);
        }
    }

    /** The spawn step's done. */
    public static void spawned() {
        DEBUG_SPAWNING.remove();
    }

    /**
     * {@code entity}'s place set, {@code snapTo}: a mob a chunk's decoration places, seeded the
     * first time, its random seeded again by where it is, its UUID drawn again, and a chicken's
     * ticks till it lays (CAL-1299).
     */
    public static void placed(Object entity) {
        Decoration d = DECORATING.get();
        if (d == null || !(entity instanceof Mob mob) || !d.seeded.add(mob)) {
            return;
        }
        RandomSource random = mob.getRandom();
        random.setSeed(d.seed(mob));
        mob.setUUID(Mth.createInsecureUUID(random));
        if (mob instanceof Chicken chicken) {
            chicken.eggTime = random.nextInt(6000) + 6000;
        }
    }

    public static void made(Entity entity) {
        RandomSource random = entity.getRandom();
        random.setSeed(RandomSupport.mixStafford13(Tape.seed() ^ entity.getId()));
        if (TAPED.contains(entity.getId())) {
            Tape.watch(random, "entity:" + entity.getId(), () -> entity.level().getGameTime());
        }
        entity.setUUID(Mth.createInsecureUUID(random));
    }

    /**
     * The entity {@code entity} a chunk's generation adds, its UUID drawn by its block where it's an
     * end crystal (CAL-260) or a minecart (CAL-889), or a mob a decoration adds that wasn't
     * snapped, from a new random of its seed (CAL-1299).
     */
    public static void generated(Object entity) {
        if (entity instanceof EndCrystal crystal) {
            long at = (crystal.getBlockX() & 4294967295L) | ((crystal.getBlockZ() & 4294967295L) << 32);
            crystal.setUUID(Mth.createInsecureUUID(new LegacyRandomSource(RandomSupport.mixStafford13(Tape.seed() ^ at))));
        } else if (entity instanceof AbstractMinecart cart) {
            long at = BlockPos.asLong(cart.getBlockX(), cart.getBlockY(), cart.getBlockZ());
            cart.setUUID(Mth.createInsecureUUID(new LegacyRandomSource(RandomSupport.mixStafford13(Tape.seed() ^ at))));
        } else if (Boolean.TRUE.equals(DEBUG_SPAWNING.get()) && entity instanceof Entity e) {
            long at = e.blockPosition().asLong();
            int type = BuiltInRegistries.ENTITY_TYPE.getId(e.getType());
            long seed = RandomSupport.mixStafford13(RandomSupport.mixStafford13(Tape.seed() ^ at) + type);
            e.setUUID(Mth.createInsecureUUID(new LegacyRandomSource(seed)));
        } else if (entity instanceof Mob mob) {
            Decoration d = DECORATING.get();
            if (d != null && d.seeded.add(mob)) {
                mob.setUUID(Mth.createInsecureUUID(new LegacyRandomSource(d.seed(mob))));
            }
        }
    }

    /** Puts the own random of the entity made with the ID `id` on the tape, from its UUID on (CAL-422). */
    static void tapeMob(int id) {
        TAPED.add(id);
    }

    // A brain's being made for the entity `body`, its lists counted from 0.
    public static void braining(Object body) {
        BRAINING.set((Entity) body);
        LISTS.get()[0] = 0;
    }

    // The brain's made.
    public static void brained() {
        BRAINING.remove();
    }

    // `list` shuffled for the mob `body`, as Collections.shuffle(list, random) shuffles it, with
    // the mob's own random for it.
    public static void shuffle(List<?> list, Object body) {
        Entity entity = (Entity) body;
        Random random;
        synchronized (SHUFFLES) {
            random = SHUFFLES.computeIfAbsent(entity, e -> new Random(
                    RandomSupport.mixStafford13(RandomSupport.mixStafford13(Tape.seed() ^ e.getId()) + 1001)));
        }
        Collections.shuffle(list, random);
    }

    // A ShufflingList's made, `random` its own.
    public static void shuffling(Object random) {
        Entity body = BRAINING.get();
        if (body == null) {
            return;
        }
        int k = LISTS.get()[0]++;
        long own = RandomSupport.mixStafford13(Tape.seed() ^ body.getId());
        ((RandomSource) random).setSeed(RandomSupport.mixStafford13(own + k + 1));
    }
}
