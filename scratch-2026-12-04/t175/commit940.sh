#!/bin/bash
# D940: apply the worktree's patch with its docs in main and commit it, unpushed.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D940 ')" != "0" ]; then
    echo "D940 taken"
    exit 1
fi
git apply --3way "$s/d940.patch"
cat "$s/d940_row.txt" >> docs/decisions.md
F="$s/d940_readme.txt" perl -0pi -e 'BEGIN { local $/; open my $f, "<", $ENV{F}; $t = <$f>; close $f; chomp $t } s{(\(\[D939\]\(\.\./docs/decisions\.md\)\))\.}{$1$t}' rig/README.md
grep -c 'D940\]' rig/README.md
git add docs/decisions.md rig/README.md src/command/dispatcher.calx src/rig/session.calx src/server/commands.calx src/server/level.calx src/server/network.calx src/test/commands.calx src/world/hopper.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg940.txt
git log --oneline -1
git status --short
