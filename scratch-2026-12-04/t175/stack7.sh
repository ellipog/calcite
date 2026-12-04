#!/bin/bash
# D933 to D936: apply each patch, and its fix where there's one, with its docs, and commit it
# locally, unpushed.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
for n in 933 934 935 936; do
    if [ "$(git show origin/main:docs/decisions.md | grep -c "^| D$n ")" != "0" ]; then
        echo "D$n taken"
        exit 1
    fi
done
prev=932
for n in 933 934 935 936; do
    git apply --3way "$s/d$n.patch"
    if [ -f "$s/d${n}_fix.patch" ]; then
        git apply --3way "$s/d${n}_fix.patch"
    fi
    cat "$s/d${n}_row.txt" >> docs/decisions.md
    N="$n" P="$prev" F="$s/d${n}_readme.txt" perl -0pi -e 'BEGIN { local $/; open my $f, "<", $ENV{F}; $t = <$f>; close $f; chomp $t } my $p = $ENV{P}; s{(\(\[D$p\]\(\.\./docs/decisions\.md\)\))\.}{$1$t}' rig/README.md
    grep -c "D$n\]" rig/README.md
    files=$(grep '^git add' "$s/commit$n.sh" | sed 's/^git add //')
    git add $files
    git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F "$s/msg$n.txt"
    git log --oneline -1
    prev=$n
done
git status --short
