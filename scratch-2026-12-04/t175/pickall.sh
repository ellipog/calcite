#!/bin/bash
# usage: pickall.sh WORKTREE COMMIT...
# Cherry-picks each commit into WORKTREE; where only the session lists conflict, resolves them
# with unionlist.calx and goes on; stops at any other conflict.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
wt="$1"
shift
cd "$wt" || exit 1
if git rev-parse -q --verify CHERRY_PICK_HEAD > /dev/null; then
    git add -A rig src docs && GIT_EDITOR=true git cherry-pick --continue > /dev/null || exit 1
fi
for c in "$@"; do
    if git cherry-pick "$c" > /dev/null 2>&1; then
        echo "ok $c"
        continue
    fi
    other=$(git diff --name-only --diff-filter=U | grep -v -x -e rig/runner/sessions.calx -e src/rig/session.calx -e rig/runner/tests/test_sessions.calx)
    if [ -n "$other" ]; then
        echo "CONFLICT $c: $other"
        exit 1
    fi
    if ! calx "$S/unionlist.calx" "$wt"; then
        echo "UNION FAILED $c"
        exit 1
    fi
    git add rig/runner/sessions.calx src/rig/session.calx rig/runner/tests/test_sessions.calx
    if ! GIT_EDITOR=true git cherry-pick --continue > /dev/null; then
        echo "CONTINUE FAILED $c"
        exit 1
    fi
    echo "ok $c (lists merged)"
done
echo "all picked"
