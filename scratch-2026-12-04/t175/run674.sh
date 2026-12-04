#!/bin/bash
# CAL-674 on main cc091427 (9c3baa00): the loot, predicate and advancement sessions, in three
# worktrees, batches 754 (wt575), 755 (wt614b) and 756 (wt600).
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
H=9c3baa00
RIG_SLOTS=6 bash $S/batch.sh 754 $S/wt575 $H loot-predicates loot-entity-predicates entity-predicate component-predicates loot-copies loot-unpack loot-hoppers container-loot template-loot looting > /dev/null 2>&1 &
sleep 2
RIG_SLOTS=6 bash $S/batch.sh 755 $S/wt614b $H adv-reach adv-tags adventure-checks brush brushes vaults traders wandering-trader trader-hurt zombie-head creeper-heads > /dev/null 2>&1 &
sleep 2
RIG_SLOTS=6 bash $S/batch.sh 756 $S/wt600 $H compost compost-pack composter-hoppers book-compost cart-loot cart-stand-loot chest-minecarts donkeychest llama-chest golem-loot zombie-loot > /dev/null 2>&1 &
wait
grep -h '^done' $S/done754.txt $S/done755.txt $S/done756.txt
