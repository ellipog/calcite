#!/bin/bash
# Carries a rebase through conflicts that are only the session name lists and the session count:
# each name list keeps ours plus the commit's new name, and the count is ours plus what the
# commit added. Stops at any other conflict.
set -eu
wt=$1
cd "$wt" || exit 1
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while [ -d .git/rebase-merge ] || [ -d "$(git rev-parse --git-dir)/rebase-merge" ]; do
    files=$(git diff --name-only --diff-filter=U)
    if [ -z "$files" ]; then
        GIT_EDITOR=true git rebase --continue > /dev/null 2>&1 || true
        continue
    fi
    for f in $files; do
        case "$f" in
            rig/runner/sessions.calx|src/rig/session.calx)
                bash $S/union.sh "$f" "NAMES@NAMES@NAMES" > /dev/null ;;
            rig/runner/tests/test_sessions.calx)
                t=$(git show REBASE_HEAD:$f | grep -o 'all.len() == [0-9]*' | grep -o '[0-9]*$')
                b=$(git show REBASE_HEAD^:$f | grep -o 'all.len() == [0-9]*' | grep -o '[0-9]*$')
                o=$(awk '/^<<<<<<< /{on=1;next} /^=======$/{on=0} on' "$f" | grep -o 'all.len() == [0-9]*' | grep -o '[0-9]*$')
                n=$((o + t - b))
                awk -v n="$n" '/^<<<<<<< /{skip=1;next} /^>>>>>>> /{skip=0; print "    assert(all.len() == " n ")"; next} skip{next} {print}' "$f" > "$f.tmp"
                mv -- "$f.tmp" "$f" ;;
            docs/*.md|README.md)
                bash $S/merge_rows.sh "$f" ;;
            *)
                echo "stop: $f in $(git rev-parse --short REBASE_HEAD)"; exit 1 ;;
        esac
        if grep -q '^<<<<<<<\|^>>>>>>>' "$f"; then echo "left: $f"; exit 1; fi
        git add -- "$f"
    done
    GIT_EDITOR=true git rebase --continue > /dev/null 2>&1 || true
done
echo "rebased: $(git log --oneline origin/main..HEAD | wc -l) commits"
