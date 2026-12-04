#!/bin/bash
# usage: savescratch.sh: copies t175's text tooling and results, the excluded local src/*.calx files and the agent
# memory notes into a new worktree on branch handoff-scratch-2026-12-04 (from origin/main), commits and pushes it.
# Writes only inside the new worktree. Deletes nothing.
set -eu
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
S=$R/build/scratch/d533/t175
W=$R/build/scratch/d533/wt-handoff-scratch
cd "$R" || exit 1
git worktree add -q -b handoff-scratch-2026-12-04 "$W" origin/main
D="$W/scratch-2026-12-04"
mkdir -p "$D/t175" "$D/local-src" "$D/memory"
cd "$S" || exit 1
cp -- *.sh *.md row*.txt done*.txt "$D/t175/"
cp -- s[0-9]*.txt "$D/t175/"
for a in audit2 audit3 audit4 audit5; do
    mkdir -p "$D/t175/$a"
    find "$a" -maxdepth 1 -name '*.md' -exec cp -- {} "$D/t175/$a/" \;
done
if [ -d t2080 ]; then mkdir -p "$D/t175/t2080"; cp -r -- t2080/. "$D/t175/t2080/"; fi
cd "$R/src" || exit 1
cp -- chunk_bot.calx data_time.calx deflate_bench.calx gen_bench.calx glob_diff.calx light_bench.calx light_real.calx regex_diff.calx states_bench.calx terrain_bench.calx worker_mem.calx "$D/local-src/"
cp -- /c/Users/Ellio/.claude/projects/C--Users-Ellio-Documents-GitHub-mc-server-calcite/memory/*.md "$D/memory/"
cd "$W" || exit 1
du -sh "$D"
git add -A -- scratch-2026-12-04
git commit -q -m "Scratch tooling, results and notes from the Windows machine, kept for the Linux move"
git push -q -u origin handoff-scratch-2026-12-04
git log --oneline -1
