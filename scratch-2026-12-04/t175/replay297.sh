#!/bin/bash
# CAL-297: after chain 295, replay CI run 46171143641's session 2 recording, whose server ended
# 4 s in, with a release build of the commit CI ran, fa69ce1b, in a copy of the artifact's world.
set -eu
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done295.txt" 2>/dev/null; do sleep 20; done
R="$S/r297"
mkdir -p "$R"
echo "start" > "$S/done297.txt"
cd "$S/wt-land" || exit 1
git checkout -q --detach fa69ce1b
calx build --release src/calcite.calx -o "$R/calcite.exe" > "$R/build.txt" 2>&1 || { echo "build failed" >> "$S/done297.txt"; exit 1; }
echo "built" >> "$S/done297.txt"
if [ ! -d "$R/world" ]; then
    cp -r "$S/art46171143641/lockstep-windows-latest/windows/world" "$R/world"
fi
cd "$R/world" || exit 1
set +e
"$R/calcite.exe" --replay recordings/2026-11-28-2.inputs > "$R/replay.txt" 2>&1
code=$?
set -e
echo "replay exit $code" >> "$S/done297.txt"
tail -40 "$R/replay.txt" >> "$S/done297.txt"
echo "chain done" >> "$S/done297.txt"
