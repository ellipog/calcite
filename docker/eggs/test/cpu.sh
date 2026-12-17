#!/bin/bash
set -euo pipefail

eggs=$(cd -- "$(dirname -- "$0")/.." && pwd)
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
mkdir "$work/bin" "$work/archive"
ln -s "$eggs/test/fake-curl.sh" "$work/bin/curl"
export PATH="$work/bin:$PATH" FAKE_ROOT="$work/fake"
# Fixtures replace only the three machine-specific inputs.
# shellcheck disable=SC2016
sed -e 's|^SERVER=/mnt/server$|SERVER="$TEST_SERVER"|' \
    -e 's| /proc/cpuinfo 2>| "$TEST_CPUINFO" 2>|' \
    -e 's|$(uname -m)|$TEST_ARCH|g' "$eggs/install.sh" > "$work/install.sh"
export TEST_SERVER="$work/server" TEST_CPUINFO="$work/cpuinfo" TEST_ARCH=x86_64
export MINECRAFT_VERSION=latest

release() {
    local tag="$1" asset dir="$FAKE_ROOT/github.com/ellipog/calcite/releases/download/$1"
    shift
    mkdir -p "$dir" "$work/archive/calcite"
    touch "$work/archive/calcite/"{LICENSE,NOTICE,README.txt}
    for asset in "$@"; do
        printf '%s\n' "$asset" > "$work/archive/calcite/calcite"
        tar -czf "$dir/$asset" -C "$work/archive" calcite
        (cd -- "$dir" && sha256sum "$asset") >> "$dir/SHA256SUMS"
    done
}

standard=calcite-linux-x64.tar.gz
legacy=calcite-linux-x64-v2.tar.gz
arm=calcite-linux-arm64.tar.gz
release nightly-2000-01-01 "$standard" "$legacy" "$arm"
release nightly-26.3 "$standard"
export CALCITE_BUILD=nightly-2000-01-01

selects() {
    local mode="$1" expected="$2" reason="${3:-}" out
    out=$(CALCITE_CPU="$mode" bash "$work/install.sh")
    [[ "$(< "$TEST_SERVER/calcite")" = "$expected" && "$out" = *"($expected)"* ]]
    [[ "$out" = *"$reason"* ]]
    printf 'ok CPU=%s (%s): %s\n' "$mode" "$TEST_ARCH" "$expected"
}

refuses() {
    local mode="$1" tag="$2" expected="$3" out before
    before=$(sha256sum "$TEST_SERVER/calcite" "$TEST_SERVER/.calcite-build")
    if out=$(CALCITE_CPU="$mode" CALCITE_BUILD="$tag" bash "$work/install.sh" 2>&1); then
        echo "Unexpected install success for CALCITE_CPU=$mode, CALCITE_BUILD=$tag" >&2
        exit 1
    fi
    [[ "$out" = *"$expected"* ]]
    [[ "$(sha256sum "$TEST_SERVER/calcite" "$TEST_SERVER/.calcite-build")" = "$before" ]]
    printf 'ok CPU=%s (%s): %s\n' "$mode" "$tag" "$expected"
}

flags='avx2 bmi1 bmi2 fma movbe'
printf 'flags\t: %s abm\n' "$flags" > "$TEST_CPUINFO"
selects auto "$standard"
TEST_ARCH=amd64 selects legacy "$legacy" 'because CALCITE_CPU=legacy'
printf 'flags\t: %s lzcnt\nflags\t: bmi1 bmi2 fma movbe lzcnt\n' "$flags" > "$TEST_CPUINFO"
selects auto "$legacy" 'does not confirm x86-64-v3 support'
selects standard "$standard"
refuses auto nightly-26.3 'Choose a CALCITE_BUILD with a Legacy archive'
refuses legacy nightly-26.3 'has no Legacy archive'
printf 'flags\t: avx2 bmi1 bmi2 fma lzcnt\n' > "$TEST_CPUINFO"
selects auto "$legacy"
printf 'flags\t: %s lzcnt\n' "$flags" > "$TEST_CPUINFO"
selects auto "$standard"
TEST_ARCH=aarch64 selects legacy "$arm"
refuses invalid nightly-2000-01-01 'Use auto, standard, or legacy.'
refuses '' nightly-2000-01-01 'Use auto, standard, or legacy.'
