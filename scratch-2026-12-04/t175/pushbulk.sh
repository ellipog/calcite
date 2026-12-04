#!/bin/bash
# usage: pushbulk.sh: pushes every local branch not in sync with origin/<name>, 20 refspecs per push, then sets
# each branch's upstream and lists any still out of sync. Never forces, deletes nothing.
set -u
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
git fetch -q origin
todo=()
for b in $(git for-each-ref --format='%(refname:short)' refs/heads); do
    [ "$(git rev-parse "refs/heads/$b")" = "$(git rev-parse -q --verify "refs/remotes/origin/$b" || echo none)" ] || todo+=("$b")
done
echo "to push: ${#todo[@]}"
i=0
while [ $i -lt ${#todo[@]} ]; do
    specs=()
    for b in "${todo[@]:$i:20}"; do specs+=("refs/heads/$b:refs/heads/$b"); done
    git push -q origin "${specs[@]}" 2>&1 | grep -v '^remote:' | tail -5
    i=$((i + 20))
done
git fetch -q origin
for b in $(git for-each-ref --format='%(refname:short)' refs/heads); do
    if [ "$(git rev-parse "refs/heads/$b")" = "$(git rev-parse -q --verify "refs/remotes/origin/$b" || echo none)" ]; then
        git branch -q --set-upstream-to="origin/$b" "$b" 2>/dev/null
    else
        echo "NOT IN SYNC $b"
    fi
done
echo done
