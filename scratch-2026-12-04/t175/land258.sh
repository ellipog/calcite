#!/bin/bash
# Land CAL-258's player-chunk-loads (the LOADS commit) and CAL-446's bundles (BASE..BUNDLES) on
# origin/main from wt-land, as two commits. usage land258.sh LOADS BASE BUNDLES FIRST_D
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-land" || exit 1
loads="$1"
base="$2"
bundles="$3"
first="$4"
second=$((first + 1))
git fetch -q
main=$(git rev-parse origin/main)
if [ "$main" != "$(git rev-parse "$base")" ]; then echo "main moved: $main"; exit 1; fi
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then echo "wt-land has changes"; exit 1; fi
git checkout -q --detach "$main"
git cherry-pick -n "$loads"
sed -e "s/\bDLOADS\b/D$first/g" "$S/d_loads.txt" >> docs/decisions.md
git diff --cached --name-only | xargs sed -i -e "s/\bDLOADS\b/D$first/g"
grep -rn "DLOADS" src rig docs || true
git add -A src rig docs
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -m "Load players' chunks 4 at a time in the rig, as vanilla's dispatcher does (CAL-258)"
git diff "$base" "$bundles" -- src rig | git apply --index
sed -e "s/\bDBUNDLE\b/D$second/g" "$S/d_bundle.txt" >> docs/decisions.md
sed -i -e "s/\bDBUNDLE\b/D$second/g" src/README.md
grep -rn "DBUNDLE" src rig docs || true
git add -A src rig docs
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -m "Put stacks in bundles and take them out in menus, with the item the client selects (CAL-446)"
git log --oneline -3
git status --short --untracked-files=no
