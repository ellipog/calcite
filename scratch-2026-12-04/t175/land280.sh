#!/bin/bash
# Lays the WIP stack out as landing commits on origin/main in wt-land, uncommitted per group:
# usage: land280.sh GROUP   (GROUP is pistons, spawners or bursts)
# Each group's WIPs are cherry-picked with -n onto HEAD; the caller adds the D row and commits.
set -eu
W=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/wt-land
cd "$W" || exit 1
case "$1" in
  pistons)  picks="423c5a85 3c532ac3 e9c17f41 7ab4a551 da607582 93579611 acc8889e 84068c77 0a53a5a5 810ab7c2 746c6b61 eed91d83" ;;
  spawners) picks="a36933a7 b0c60c75 3bcda775 f766e1d6 a99f28d3 88a669be a916305b" ;;
  bursts)   picks="e7a7c36e" ;;
  *) echo "unknown group $1"; exit 1 ;;
esac
for c in $picks; do
  git cherry-pick -n "$c" || { echo "conflict at $c"; exit 1; }
done
git status --short
echo "picked $1"
