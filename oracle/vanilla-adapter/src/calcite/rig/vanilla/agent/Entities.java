package calcite.rig.vanilla.agent;

import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.WeakHashMap;
import net.minecraft.util.Mth;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.boss.enderdragon.EndCrystal;
import net.minecraft.world.entity.vehicle.minecart.AbstractMinecart;
import net.minecraft.core.BlockPos;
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
 */
public final class Entities {
    private static final ThreadLocal<Entity> BRAINING = new ThreadLocal<>();
    private static final ThreadLocal<int[]> LISTS = ThreadLocal.withInitial(() -> new int[1]);
    private static final Map<Entity, Random> SHUFFLES = new WeakHashMap<>();
    // The IDs of the mobs whose own randoms go on the tape, `mobtape=ID` (CAL-422).
    private static final Set<Integer> TAPED = new HashSet<>();

    private Entities() {
    }

    public static void made(Entity entity) {
        RandomSource random = entity.getRandom();
        random.setSeed(RandomSupport.mixStafford13(Tape.seed() ^ entity.getId()));
        if (TAPED.contains(entity.getId())) {
            Tape.watch(random, "entity:" + entity.getId(), () -> entity.level().getGameTime());
        }
        entity.setUUID(Mth.createInsecureUUID(random));
    }

    /** The entity {@code entity} a chunk's generation adds, its UUID drawn by its block where it's an end crystal (CAL-260) or a minecart (CAL-889). */
    public static void generated(Object entity) {
        if (entity instanceof EndCrystal crystal) {
            long at = (crystal.getBlockX() & 4294967295L) | ((crystal.getBlockZ() & 4294967295L) << 32);
            crystal.setUUID(Mth.createInsecureUUID(new LegacyRandomSource(RandomSupport.mixStafford13(Tape.seed() ^ at))));
        } else if (entity instanceof AbstractMinecart cart) {
            long at = BlockPos.asLong(cart.getBlockX(), cart.getBlockY(), cart.getBlockZ());
            cart.setUUID(Mth.createInsecureUUID(new LegacyRandomSource(RandomSupport.mixStafford13(Tape.seed() ^ at))));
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
