#!/bin/bash
# usage: runat_agent2.sh TAG WORKTREE COMMIT [SESSION[+ARG...]...]
# As runat_agent.sh; a session may carry extra runner arguments after +, as chicken-jockey+--tape-mob+5.
# runat.sh, but builds the vanilla agent from COMMIT's oracle before the sessions, so a commit
# whose sessions pass the agent new arguments gets an agent that knows them.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
tag="$1"
wt="$2"
commit="$3"
shift 3
echo "start $commit (agent)" > "$S/done$tag.txt"
cd "$wt" || exit 1
git checkout -q --detach "$commit" || { echo "checkout failed: $commit" >> "$S/done$tag.txt"; exit 1; }
if ! calx oracle/adapter.calx > "$S/agent$tag.txt" 2>&1; then
    echo "agent build failed" >> "$S/done$tag.txt"
    exit 1
fi
echo "agent built" >> "$S/done$tag.txt"
: > "$S/check$tag.txt"
for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
    if ! calx check "$t" >> "$S/check$tag.txt" 2>&1; then
        echo "check failed: $t" >> "$S/check$tag.txt"
        echo "check failed: $t" >> "$S/done$tag.txt"
        exit 1
    fi
done
echo "checks passed" >> "$S/done$tag.txt"
for spec in "$@"; do
    name="${spec%%+*}"
    extra=""
    if [ "$spec" != "$name" ]; then extra="${spec#*+}"; extra="${extra//+/ }"; fi
    out="$S/sess$tag-$name.txt"
    calx rig/runner/sessions.calx --config "$name" --trace-controls $extra > "$out" 2>&1
    echo "session done" >> "$out"
    echo "done $name: $(grep -E '^play ' "$out")" >> "$S/done$tag.txt"
done
echo "all done $tag" >> "$S/done$tag.txt"
bash "$S/checkall.sh" "$wt" > "$S/checkall$tag.txt" 2>&1
echo "checkall done $tag" >> "$S/done$tag.txt"
