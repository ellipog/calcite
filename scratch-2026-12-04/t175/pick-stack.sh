#!/bin/bash
# usage: pick-stack.sh WT COMMIT...: in worktree WT, cherry-picks each COMMIT. A conflict only in the
# scenario lists (rig/runner/sessions.calx, src/rig/session.calx) and the session count
# (rig/runner/tests/test_sessions.calx) is resolved: the lists by merge-lists.sh. After each pick the
# count is set to the count before it plus what the commit adds (amending where a merge got it
# wrong). Any other conflict stops it, left for a hand.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$1"
shift
cd "$W" || exit 1
t=rig/runner/tests/test_sessions.calx
for c in "$@"; do
    now=$(grep -o 'all.len() == [0-9]*' "$t" | grep -o '[0-9]*$')
    delta=0
    d=$(git diff "$c^" "$c" -- "$t" | grep 'all.len() ==' | grep -o '== [0-9]*' | grep -o '[0-9]*' | paste -sd' ' || true)
    if [ -n "$d" ]; then
        read -r old new <<< "$d"
        delta=$((new - old))
    fi
    want=$((now + delta))
    if ! git cherry-pick "$c" > /tmp/pick-stack.txt 2>&1; then
        lists=""
        for f in $(git diff --name-only --diff-filter=U); do
            case "$f" in
                rig/runner/sessions.calx|src/rig/session.calx) lists="$lists $f" ;;
                "$t") ;;
                *) echo "CONFLICT at $c in $f"; exit 1 ;;
            esac
        done
        if [ -n "$lists" ]; then
            bash "$S/merge-lists.sh" "$W" $lists
        fi
        if grep -q '^<<<<<<< ' "$t"; then
            s=$(grep -n '^<<<<<<< ' "$t" | cut -d: -f1)
            sed -i -e "$((s + 2)),$((s + 4))d" -e "${s}d" "$t"
        fi
        sed -i "s/all.len() == [0-9]*)/all.len() == $want)/" "$t"
        git add -- rig/runner/sessions.calx src/rig/session.calx "$t"
        GIT_EDITOR=true git cherry-pick --continue > /dev/null
        echo "picked $c with lists merged -> $(git rev-parse --short HEAD), count $want"
        continue
    fi
    if ! grep -q "all.len() == $want)" "$t"; then
        sed -i "s/all.len() == [0-9]*)/all.len() == $want)/" "$t"
        git add -- "$t"
        git commit -q --amend --no-edit
        echo "picked $c -> $(git rev-parse --short HEAD), count set to $want"
        continue
    fi
    echo "picked $c -> $(git rev-parse --short HEAD), count $want"
done
