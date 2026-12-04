#!/usr/bin/env bash
# Waits until the batch tagged $1 has written "all done $1" to its done file, then prints the
# file. Used to wait on a batch whose own background wrapper was stopped.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
f="$S/done$1.txt"
until [ -f "$f" ] && grep -q "^all done $1" "$f"; do
    sleep 30
done
cut -c1-130 "$f"
