#!/bin/bash
# usage: pushall.sh: pushes every local branch that origin lacks or is behind on, with -u, retrying twice;
# then lists any branch not in sync with origin/<same name>. Deletes nothing, never forces.
set -u
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
git fetch -q origin
for b in $(git for-each-ref --format='%(refname:short)' refs/heads); do
    l=$(git rev-parse "refs/heads/$b")
    r=$(git rev-parse -q --verify "refs/remotes/origin/$b" || true)
    if [ "$l" = "$r" ]; then
        git branch -q --set-upstream-to="origin/$b" "$b" 2>/dev/null
        continue
    fi
    ok=no
    for t in 1 2 3; do
        if git push -q -u origin "refs/heads/$b:refs/heads/$b" 2>/tmp/pushall.err; then ok=yes; break; fi
        sleep 3
    done
    [ "$ok" = yes ] && echo "pushed $b" || echo "FAILED $b: $(tail -2 /tmp/pushall.err | tr '\n' ' ')"
done
git fetch -q origin
echo "--- not in sync:"
for b in $(git for-each-ref --format='%(refname:short)' refs/heads); do
    [ "$(git rev-parse "refs/heads/$b")" = "$(git rev-parse -q --verify "refs/remotes/origin/$b" || echo none)" ] || echo "$b"
done
