#!/bin/bash
# Starts again the six runners' chains the T3 restart of 2026-12-01 01:2x killed. A batch it
# stopped part way runs its remaining sessions under TAGr; the batches after it wait as before.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S" || exit 1

q() { # q AFTER TAG RUNNER COMMIT SESSIONS...
    local after="$1" tag="$2" runner="$3" commit="$4"; shift 4
    bash names.sh "$commit" "$@" > /dev/null || { echo "names failed for $tag:"; bash names.sh "$commit" "$@"; }
    nohup bash queue.sh "$after" "$tag" "$S/$runner" "$commit" "$@" > "q$tag.log" 2>&1 &
    echo "queued $tag after $after on $runner at $commit: $*"
}
q2() {
    local after="$1" tag="$2" runner="$3" commit="$4"; shift 4
    nohup bash queue2.sh "$after" "$tag" "$S/$runner" "$commit" "$@" > "q$tag.log" 2>&1 &
    echo "queued $tag after $after on $runner at $commit: $*"
}

# wt-clear: 516 part way, then 517, 519.
q 512 516r wt-clear 4d195703 $(bash remaining.sh 516 end-pearl saved-place ride-clash ride-save end gamerules select lectern-menu world-commands trident-drop raid raid-wave raid-villagers raid-hurt raid-banner zpiglins wolf-anger death)
q 516r 517 wt-clear 131a4395 loot-copies explorer-maps item-modifiers
q 517 519 wt-clear d81932bf odd-spawns book-compost locks-vines op-blocks op-screens command-edit command-carts place-commands spawners spawner-rules spawner-kinds spawner-guardians spawner-gear spawner-cart trial-spawners trial-pair spawn-eggs lectern-menu compost composter-hoppers command-blocks structure-blocks golem-statue block-items signs hive-fire hivebreak blasts tnt potent-sulfur snowballs tridents bullet-hit rocket-bursts pot-break chorus falling sculk-shriek eyes

# wt-run3: 514 part way, then 521, 542.
q 510 514r wt-run3 a8233ac9 $(bash remaining.sh 514 random-sequences data-compute store-block command-limits function-permission item-entity-slots kill-riders damage-things dragon-kill-command rule-values test-suggestions compute-env select place-commands fight-kill crystals)
q 514r 521 wt-run3 bd897524 tp-riders portal-riders riding mounted ride-save portal-carts boats dolphin-boats tp-dimension piglin-ride portal-piglins leash-riders arrow-riders
q 521 542 wt-run3 5bf8619e huddle duel teammates rivals glide world-commands siege dragon-fireball arrow-targets zoglins mounted steered duel-thorns talk bossbars smashes duel-sweep spear-duel spear-magic trial-pair watched-uses checks select horseinv leaps eggs maps thorns-sword requeue death-bursts death death_peaceful hardcore attack swim terrain seeded caves locate tp-dimension entity-tp end gateways fight-respawn forceload

# wt-run2: 539 part way, then 555, 545.
q 536 539r wt-run2 886b8d4f $(bash remaining.sh 539 dolphin witnesses leads dispense-entities happy-ghasts jockeys tp-dimension locate explorer-maps tickers world-commands)
q 539r 555 wt-run2 0315c110 place-edge end death-bursts hardcore fight-respawn gateways world-commands
q2 555 545 wt-run2 2cbfc90f ghast-quad-leash leashwalk leash-riders bee-hive-riders+--tape llama-fall llama-trader-breed+--tape-mob+2+--tape-mob+3 chicken-jockey+--tape-mob+4 armadillo-leashed+--tape-mob+2 snow-walkers+--tape undead-horses+--tape

# wt-run5: 540 not begun, then 541, 543, 544.
q 537 540r wt-run5 533b4c63 $(bash remaining.sh 540 happy-ghasts egg-babies-488 happy-ghast-leash golem-leads boat-leads dolphin witnesses dispense-entities leads anvil-witnesses)
q 540r 541 wt-run5 cf3a56cd score-compare random-reset pillar-axis mushroom-blocks tall-flowers sprouts-blossoms boat-woods water-effects trade-levels variant-eggs fishing-luck
q 541 543 wt-run5 bb09db28 item-functions bossbar-styles corals wall-heads nether-vines snowy-soils stem-fruit dry-plants pane-grates glazed-pistons leaf-kinds growth-particles hot-cube crafter-specials lingering-throw cartographer-maps
q 543 544 wt-run5 c1aad13a jigsaw-generate structure-origin locate structure-piece place-commands structure-blocks template-loot terrain

# wt-run4: 546 part way, then 552, 553.
q 538 546r wt-run4 9ed764c4 $(bash remaining.sh 546 preset-debug flat-layers flat-structures flat-preset flat-features preset-single-biome pack-preset pack-dimension plains seeded walls compressed end select hardcore death)
q 546r 552 wt-run4 e3c12670 items_saved hurt-save terrain ride-save beehome saved locate-saved raid scores
q 552 553 wt-run4 b8b1dc92 menu-destroy pig-eat strider-breed rider-break ridden-break egg-load boat-dry place-blocked bow-death immune-falls egg-land riding ride-save boats minecarts mounted spawn-eggs spawn-egg-kinds select end dragon feed

# wt-run6: 549 part way, then 551, 556.
q 554 549r wt-run6 24485140 $(bash remaining.sh 549 omen-convert creative-drops weapon-types attack clicks crafts enchanted dyed inventory lectern-clicks shield-types sulfur-stand limited-crafting zombie-convert cure drowned-villager sulfur-cubes lightning)
q 549r 551 wt-run6 b3090335 wind-deflect
q 551 556 wt-run6 24aaaa1e terrain plains seeded caves
