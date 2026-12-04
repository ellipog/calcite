#!/bin/bash
# Land CAL-443 and CAL-444 from wt-land as one commit on origin/main. usage land443.sh DSIGN DSCAF
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-land" || exit 1
ds="$1"
dc="$2"
git fetch -q
base=$(git merge-base HEAD origin/main)
main=$(git rev-parse origin/main)
if [ "$base" != "$main" ]; then echo "main moved: $main"; exit 1; fi
sed -e "s/DSIGN/$ds/; s/DSCAF/$dc/" "$S/d_signs.txt" >> docs/decisions.md
sed -i -e "s/\[DXXXX\](..\/docs\/decisions.md)/[$ds](..\/docs\/decisions.md)/g; s/\[DSCAF\](..\/docs\/decisions.md)/[$dc](..\/docs\/decisions.md)/g" src/README.md
grep -c "DXXXX\|DSCAF\|DSIGN" src/README.md docs/decisions.md || true
git reset -q --soft "$main"
git add docs/decisions.md src/README.md rig/runner/session_configs.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx src/protocol/play.calx src/rig/session.calx src/server/configuration.calx src/server/level.calx src/server/network.calx src/test/item_use.calx src/world/block_level.calx src/world/block_use.calx src/world/block_updates.calx src/world/placing.calx
git status --short
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -m "Edit, dye, glow and wax signs, and place scaffolding as vanilla does (CAL-443, CAL-444)"
git log --oneline -1
