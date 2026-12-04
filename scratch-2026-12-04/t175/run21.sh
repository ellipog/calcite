#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-clear" || exit 1
for name in dolphin-boats boat-leads; do
    calx rig/runner/sessions.calx --config "$name" > "$S/sess-$name.txt" 2>&1
    echo "session done" >> "$S/sess-$name.txt"
done
# The same session with the dolphin's following of boats left out, to see it's what's matched.
sed -i 's|            self.goals.add(8, 0u32, false, Goal.Dolphin(DOLPHIN_FOLLOW_BOAT))||' src/world/mob.calx
echo "goal lines left: $(grep -c "DOLPHIN_FOLLOW_BOAT))" src/world/mob.calx)" > "$S/off-check.txt"
calx rig/runner/sessions.calx --config dolphin-boats > "$S/sess-dolphin-boats-off.txt" 2>&1
echo "session done" >> "$S/sess-dolphin-boats-off.txt"
git checkout -q -- src/world/mob.calx
git apply --include=src/world/mob.calx "$S/cart.diff"
calx rig/runner/sessions.calx --config boats > "$S/sess-boats.txt" 2>&1
echo "session done" >> "$S/sess-boats.txt"
echo "all done"
