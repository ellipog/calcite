#!/bin/bash
# usage: after14.sh: waits for stack 14's checks to finish, then runs stackrun15.sh. Deletes nothing.
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q 'FAILED\|batch 1634 started' "$S/stackrun14.txt"; do sleep 30; done
bash "$S/stackrun15.sh"
