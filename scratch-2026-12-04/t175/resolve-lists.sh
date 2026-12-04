#!/bin/bash
# usage: resolve-lists.sh WT COUNT: in worktree WT, mid cherry-pick, resolves a one-hunk conflict in
# each of rig/runner/sessions.calx and src/rig/session.calx (the scenario lists) by taking the
# picked commit's line and putting "spawn-flags" back after "nightmares" (stack 6's CAL-751), and
# rig/runner/tests/test_sessions.calx's count conflict as COUNT. Edits only those files.
set -eu
cd "$1" || exit 1
count="$2"
for f in rig/runner/sessions.calx src/rig/session.calx; do
    if ! grep -q '^<<<<<<< ' "$f"; then
        continue
    fi
    s=$(grep -n '^<<<<<<< ' "$f" | cut -d: -f1)
    if [ "$(grep -c '^<<<<<<< ' "$f")" != 1 ] || [ "$(sed -n "$((s + 2))p" "$f")" != "=======" ]; then
        echo "$f: not a one-line hunk"
        exit 1
    fi
    sed -i -e "$((s + 3))s/\"nightmares\", \"gamerules\"/\"nightmares\", \"spawn-flags\", \"gamerules\"/" -e "$((s + 4))d" -e "$s,$((s + 2))d" "$f"
    grep -q '"nightmares", "spawn-flags", "gamerules"' "$f" || { echo "$f: no spawn-flags"; exit 1; }
done
f=rig/runner/tests/test_sessions.calx
if grep -q '^<<<<<<< ' "$f"; then
    s=$(grep -n '^<<<<<<< ' "$f" | cut -d: -f1)
    sed -i -e "$((s + 1))s/== [0-9]*)/== $count)/" -e "$((s + 2)),$((s + 4))d" -e "${s}d" "$f"
    grep -n 'all.len() ==' "$f"
fi
grep -l '^<<<<<<<\|^>>>>>>>' rig/runner/sessions.calx src/rig/session.calx "$f" && exit 1
echo resolved
