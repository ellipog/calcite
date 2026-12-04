#!/bin/bash
# usage: stackrun.sh: verifies the landing stack in wt-landing, runs the unit tests its cards
# touched one at a time, then starts its two rig batches, 1589 in wt-landing and 1590 in wt727,
# at the same commit. Output goes to stackrun.txt. Nothing is deleted.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-landing"
out="$S/stackrun.txt"
commit=$(git -C "$W" rev-parse HEAD)
echo "stack $commit $(date +%T)" > "$out"
if ! bash "$S/verifyq.sh" "$W" >> "$out" 2>&1; then
    echo "verify FAILED" >> "$out"
    exit 1
fi
cd "$W" || exit 1
failed=0
for t in access play mob living debug_level brain_dump goal_names minecart boat_rider arrow item_entity falling_block thrown combat level tickets block_entity_ticks generated_templates invalid_ticking dismount omen_spawner; do
    if calx "src/test/$t.calx" > "$S/stacktest-$t.txt" 2>&1 && [ "$(tail -1 "$S/stacktest-$t.txt" | tr -d '\r')" = "ok" ]; then
        echo "test $t ok" >> "$out"
    else
        echo "test $t FAILED" >> "$out"
        tail -15 "$S/stacktest-$t.txt" >> "$out"
        failed=1
    fi
done
if [ "$failed" != 0 ]; then
    echo "tests FAILED $(date +%T)" >> "$out"
    exit 1
fi
echo "tests passed $(date +%T)" >> "$out"
git -C "$S/wt727" checkout -q --detach "$commit" || { echo "wt727 checkout FAILED" >> "$out"; exit 1; }
RIG_SLOTS=4 nohup bash "$S/batchq.sh" 1589 "$W" "$commit" "--keep" \
    pack-enchantments arrows arrow-thorns trident-throws crossbow-shots riptide-hit wind-thorns spear-thorns \
    old-lists receivers border-paths world-commands select death end end-portal-mob fight-respawn arrow-border terrain night minecarts riding steering jockeys broadcast-range debug-views magma \
    item-modifiers loot-copies container-loot recipe-book kill-blows forgive-death fight-kill loot-entity-predicates creeper tnt blasts wither crystals tnt-minecarts creeper-heads \
    zombie-eggs egg-boat chest-minecarts cart-loot loot-unpack hopper-cart-menu boats zombie cart-stand-loot zombie-reinforce \
    rule-screen structure-origin nether-water tp-dimension tp-riders portal-riders \
    > "$S/nohup1589.txt" 2>&1 &
RIG_SLOTS=4 nohup bash "$S/batchq.sh" 1590 "$S/wt727" "$commit" "--keep" \
    spectator-chunks entity-tp end-portal-riders sleep-hurt asleep villagers wolves wolf-defend sweep-pets sweep-wild-wolf cats naming team-allies wolf-team teammates dosed beacons undying mounted fall items villager lightning cure villager-hero \
    forceload chunk-spawns portal-carts portal-piglins scores kill-unliving entity-commands armor-swap inventory place-commands place-edge jigsaw-generate structure-piece structure-blocks bone-meal trees locate locate-saved explorer-maps eye-throws \
    falling brush brushes landing-data thrown-blocks falling-rider \
    skeleton-trap zombie-doors zombie-doors-489 plates webs trips allays allay-notes allay-dupe wardens bell place use hives piglins hoglins goats frogs axolotls breezes \
    > "$S/nohup1590.txt" 2>&1 &
echo "batches 1589 and 1590 started $(date +%T)" >> "$out"
