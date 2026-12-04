#!/bin/bash
# Waits for batch 402's last session (allay-dupe, pid 52708) to end in wt-run2, then runs the
# batches queued behind it there: 404 (clicks debug, CAL-216), 406 (duel-thorns repro, CAL-287),
# 407 (CAL-411's flying sessions at its tip, with the ones 402 never reached).
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
EXTRA="--tape" bash "$S/runat_extra.sh" 406 "$S/wt-run2" 20436673 duel-thorns
grep "^done" "$S/done406.txt"
bash "$S/runat_agent.sh" 407 "$S/wt-run2" bda808df allays parrot-snow allay-dupe bees beeflight beehome beealert bee-sting ghastlings wither
grep "^done" "$S/done407.txt"
