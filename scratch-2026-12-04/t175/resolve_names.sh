#!/bin/bash
# Resolves a rebase's name-list conflicts in worktree $1: keeps main's side and adds the scenario $2
# at the end of its list; the runner test's count is main's plus one.
set -eu
w=$1
name=$2
for f in src/rig/session.calx rig/runner/sessions.calx; do
    awk -v n="$name" '
        /^<<<<<<< / { side = 1; next }
        /^=======$/ && side == 1 { side = 2; next }
        /^>>>>>>> / && side == 2 { side = 0; next }
        side == 2 { next }
        side == 1 { sub(/"\]/, "\", \"" n "\"]"); print; next }
        { print }
    ' "$w/$f" > "$w/$f.resolved"
    mv -- "$w/$f.resolved" "$w/$f"
done
f=rig/runner/tests/test_sessions.calx
awk '
    /^<<<<<<< / { side = 1; next }
    /^=======$/ && side == 1 { side = 2; next }
    /^>>>>>>> / && side == 2 { side = 0; next }
    side == 2 { next }
    side == 1 && match($0, /[0-9]+/) { $0 = substr($0, 1, RSTART - 1) (substr($0, RSTART, RLENGTH) + 1) substr($0, RSTART + RLENGTH); print; next }
    { print }
' "$w/$f" > "$w/$f.resolved"
mv -- "$w/$f.resolved" "$w/$f"
grep -c '^<<<<<<<\|^>>>>>>>' "$w/src/rig/session.calx" "$w/rig/runner/sessions.calx" "$w/$f" || true
