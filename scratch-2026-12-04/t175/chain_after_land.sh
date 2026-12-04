#!/bin/bash
# The agent rebuilt with goals.txt (CAL-419), then batches 283 (respawn-near, death-bursts on the
# stack), 284 (place-commands, cram and striders, with the cramming fix, each mob's draws labelled
# and the goals trace; CAL-438, CAL-290, CAL-419) and 281 (CAL-383's chat and the rest), one after
# another in wt-clear.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
cd "$S/wt-clear" || exit 1
git checkout -q --detach b175106248fd2e2dd2740c78de2a6771fb8eb0d8 || { echo "checkout failed" > "$S/done_agent.txt"; exit 1; }
if calx oracle/adapter.calx > "$S/agent_build.txt" 2>&1; then
    echo "agent built" > "$S/done_agent.txt"
else
    echo "agent build failed" > "$S/done_agent.txt"
    exit 1
fi
bash "$S/runat.sh" 283 "$S/wt-clear" ed75ebfcf89aa8003f63b7e63ac666d701237edc respawn-near death-bursts
echo "chain done" >> "$S/done283.txt"
bash "$S/runat.sh" 284 "$S/wt-clear" b175106248fd2e2dd2740c78de2a6771fb8eb0d8 place-commands cram striders
echo "chain done" >> "$S/done284.txt"
bash "$S/chain281.sh" e084d07c7b95195d1c457e4c0ee62d80adbdfbca
echo "all chains done" >> "$S/done_chain.txt"
