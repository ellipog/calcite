#!/bin/bash
# Land CAL-420's bubble fix as D1110 on a branch off origin/main, from a worktree of its own.
set -eu
REPO=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
S=$REPO/build/scratch/d533/t175
WT=$S/wt-420
cd "$REPO" || exit 1
git worktree add -q -b land420 "$WT" origin/main
cd "$WT" || exit 1
git cherry-pick --no-commit af0fdd6a
ROW=$(sed -e 's/^| DNUM |/| D1110 |/' -e 's/ RESULTS |$/ `dolphin-nautilus` still matches, 1268 of 1268; in `nautilus-fight` the bubble sounds at `nautilus-fight-7` and `nautilus-fight-hit` now match. Its other differences come from the chunk ticks of game time 45 that vanilla runs a tick late in some runs (CAL-350): 12 to 14 differ in those runs, 75 to 77 in the others. |/' "$S/d_c420.txt")
printf '%s\n' "$ROW" >> docs/decisions.md
git add docs/decisions.md src/world/entities.calx src/world/mob.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -m "D1110: a nautilus's bubbles are drawn after its push (CAL-420)" -m "AbstractNautilus.tick spawns its bubbles after super.tick(), whose aiStep ends with pushEntities, so the chance reads the pushed motion. Calcite drew in its own tick before the level's push. The draw is now due at the tick's end and made after the push, as a panda's roll is."
git log --oneline -2
tail -c 400 docs/decisions.md
