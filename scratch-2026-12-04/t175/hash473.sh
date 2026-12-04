#!/bin/bash
# Times vanilla 26.3's start, to "Done", in a fresh folder of its own, with and without constant
# identity hashes (CAL-473). Each folder is made here and removed after.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
JAR=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/oracle/jars/server-26.3.jar
J=/c/Users/Ellio/tools/jdk-25.0.5+8/bin/java
run() {
    name="$1"
    shift
    dir="$S/hash473-$name"
    mkdir -p "$dir"
    cd "$dir" || exit 1
    echo "eula=true" > eula.txt
    printf 'level-seed=473\nonline-mode=false\nserver-port=25873\nview-distance=6\n' > server.properties
    start=$(date +%s)
    "$J" -Xmx2G "$@" -jar "$JAR" nogui > out.txt 2>&1 &
    pid=$!
    until grep -q "Done (" out.txt 2>/dev/null || ! kill -0 "$pid" 2>/dev/null; do sleep 1; done
    end=$(date +%s)
    echo "$name: $((end - start))s, $(grep -o 'Done ([0-9.]*s)' out.txt || echo 'no Done')"
    kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
    cd "$S" || exit 1
    rm -rf -- "$dir"
}
run plain
run constant -XX:+UnlockExperimentalVMOptions -XX:hashCode=2
