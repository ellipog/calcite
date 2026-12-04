#!/bin/bash
# Applies the worktree's patch dN.patch with its docs in main and commits it, unpushed:
# commit_n.sh N PREV, where PREV is the decision the readme text goes after.
set -eu
n="$1"
prev="$2"
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c "^| D$n ")" != "0" ]; then
    echo "D$n taken"
    exit 1
fi
files=$(grep '^+++ b/' "$s/d$n.patch" | sed 's|^+++ b/||' | sort -u | tr '\n' ' ')
git apply --3way "$s/d$n.patch"
cat "$s/d${n}_row.txt" >> docs/decisions.md
F="$s/d${n}_readme.txt" P="$prev" perl -0pi -e 'BEGIN { local $/; open my $f, "<", $ENV{F}; $t = <$f>; close $f; chomp $t } my $p = $ENV{P}; s{(\(\[D$p\]\(\.\./docs/decisions\.md\)\))\.}{$1$t}' rig/README.md
grep -c "D$n\]" rig/README.md
git add docs/decisions.md rig/README.md $files
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F "$s/msg$n.txt"
git log --oneline -1
git status --short
