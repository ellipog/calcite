#!/bin/bash
# Land CAL-446 from wt-land as one commit on origin/main. usage land446.sh COMMIT FIRST_D
# FIRST_D is the first free decision number; the nine rows take it and the eight after.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-land" || exit 1
commit="$1"
first="$2"
git fetch -q
git merge -q --ff-only "$commit"
base=$(git merge-base HEAD origin/main)
main=$(git rev-parse origin/main)
if [ "$base" != "$main" ]; then echo "main moved: $main"; exit 1; fi
n=$first
script=""
for p in DPICK DBOOK DRBOOK DSEEN DQUERY DRULES DSPEC DDEBUG DBLOCKS; do
  script="$script s/\\b$p\\b/D$n/g;"
  n=$((n + 1))
done
sed -e "$script" "$S/d_pick.txt" >> docs/decisions.md
sed -i -e "$script" src/README.md
grep -c "DPICK\|DBOOK\|DRBOOK\|DSEEN\|DQUERY\|DRULES\|DSPEC\|DDEBUG\|DBLOCKS" src/README.md docs/decisions.md || true
tail -9 docs/decisions.md | cut -c1-12
git reset -q --soft "$main"
git add docs/decisions.md rig/runner/session_configs.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx src/README.md src/protocol/play.calx src/rig/session.calx src/server/level.calx src/server/network.calx src/world/advancements.calx src/world/game_rule_map.calx src/world/recipes.calx
git status --short
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -m "Pick blocks and mobs, write books, keep the recipe book and advancement tab, and handle ops' screens as vanilla does (CAL-446)"
git log --oneline -1
