#!/bin/bash
# usage: prune-sessions.sh list|delete
# Lists (or deletes) the rig session folders in this scratch area's runner worktrees whose latest
# comparison anywhere here matched fully and which no run has touched for 180 minutes. Nothing
# else is touched: only S/wt-*/build/rig/sessions/NAME folders.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
mode="$1"
cd "$S" || exit 1
for runner in wt-clear wt-run2 wt-run3 wt-run4 wt-run5 wt-run6 wt-fuzz wt-sq; do
    base="$S/$runner/build/rig/sessions"
    [ -d "$base" ] || continue
    for dir in "$base"/*/; do
        name=$(basename "$dir")
        [ -n "$name" ] || continue
        # Touched in the last 180 minutes: a batch may be using it.
        if [ -n "$(find "$dir" -maxdepth 2 -mmin -180 -print -quit 2>/dev/null)" ]; then continue; fi
        # Only this session's own comparisons: a batch tag has no `-`, so `sess*-saved.txt` would
        # also take `sess561-locate-saved.txt`.
        latest=$(cd "$S" && ls -t sess*-"$name".txt 2>/dev/null | grep -x "sess[^-]*-$name\.txt" | head -1 || true)
        [ -n "$latest" ] && latest="$S/$latest"
        [ -n "$latest" ] || continue
        # The latest comparison must have a play line that matches with 0 differ.
        if grep -q '^play  *match .* 0 differ' "$latest" && ! grep -q '^play  *differs' "$latest"; then
            target="$base/$name"
            case "$target" in
                "$S"/wt-*/build/rig/sessions/?*) ;;
                *) echo "refusing $target"; exit 1 ;;
            esac
            if [ "$mode" = delete ]; then
                rm -rf -- "$target"
                echo "deleted $target"
            else
                echo "$target"
            fi
        fi
    done
done
