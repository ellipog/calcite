#!/bin/bash
# usage: batchq.sh TAG WORKTREE COMMIT "FLAGS" [SESSION...]: batchp.sh that refuses a WORKTREE that is not the top of its own git worktree, as an emptied t175 folder falls through to the main checkout
# runat_agent.sh in one of RIG_SLOTS slots (4 unless set), so no more batches run at once than
# the PC takes without timing-sensitive sessions flaking; a batch waits for a free slot. Before
# it starts, the rig's cleanup (CAL-668): landed worktrees, old batch output and session folders
# go, the vanilla cache is kept under its cap, and it waits while the disk has under 40 GiB
# free. The cleanup's output goes to cleanup.log.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
slots=${RIG_SLOTS:-4}
wt="$2"
top=$(git -C "$wt" rev-parse --show-toplevel 2>/dev/null)
if [ "$(cd "$wt" 2>/dev/null && pwd -P)" != "$(cd "$top" 2>/dev/null && pwd -P)" ] || [ -z "$top" ]; then
    echo "batchq: $wt is not a git worktree of its own (its top is ${top:-none}), not run" >&2
    exit 1
fi
mkdir -p "$S/slots"
# A slot is a folder holding the PID of the batch in it; one whose batch has ended is free.
slot=""
while [ -z "$slot" ]; do
    for i in $(seq 1 "$slots"); do
        d="$S/slots/$i"
        if [ -d "$d" ]; then
            pid=$(cat "$d/pid" 2>/dev/null || echo "")
            if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
                continue
            fi
            # Just taken, its PID not written yet.
            if [ -z "$pid" ] && [ $(( $(date +%s) - $(stat -c %Y "$d") )) -lt 60 ]; then
                continue
            fi
            rm -f -- "$d/pid"
            rmdir -- "$d" 2>/dev/null || continue
        fi
        if mkdir -- "$d" 2>/dev/null; then
            echo $$ > "$d/pid"
            slot="$d"
            break
        fi
    done
    if [ -z "$slot" ]; then
        sleep 2
    fi
done
echo "slot $(basename "$slot") of $slots" > "$S/slot$1.txt"
# The batch's own worktree's cleanup once it has one, else CAL-668's.
cleaner="$S/wt-clean"
if [ -f "$wt/rig/runner/cleanup.calx" ]; then
    cleaner="$wt"
fi
{
    echo "== $(date '+%F %T') before batch $1"
    cd "$cleaner" || exit 1
    calx rig/runner/cleanup.calx --keep "$S/keep-batches.txt" --min-free-gb 40 --wait 2>&1 | grep -v "HEAD isn't on origin/main"
} >> "$S/cleanup.log" 2>&1
bash "$S/runat_flags.sh" "$@"
status=$?
rm -f -- "$slot/pid"
rmdir -- "$slot" 2>/dev/null
exit $status
