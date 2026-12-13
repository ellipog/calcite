#!/bin/bash
# Installs or updates Calcite for the Pterodactyl and Pelican eggs. The panel runs it in the
# installer container with the server's files at /mnt/server. It replaces the program, its
# library and its notices, and nothing else: the world, the settings and the plugins stay.
#
# CALCITE_BUILD: `latest` (the newest nightly from main) or a release tag such as
# nightly-2026-12-13.
#
# Both eggs embed this file as their install script. After editing it, update them with
#   jq --indent 4 --rawfile s docker/eggs/install.sh '.scripts.installation.script = $s' <egg>
# written to a new file that then replaces the egg. CI checks they match.
set -euo pipefail

REPO=https://github.com/ellipog/calcite
SERVER=/mnt/server
BUILD="${CALCITE_BUILD:-latest}"

# What a release's calcite/ folder holds, every one required. A release with anything else, or
# without one of these, fails the install and leaves the server as it was: a file this script
# doesn't know may be one Calcite needs, so a release that adds one comes with an egg update.
FILES=(calcite libwasmtime.so LICENSE NOTICE README.txt THIRD_PARTY.txt)

WORK=""
STAGE=""
cleanup() {
    if [ -n "$STAGE" ]; then rm -rf -- "$STAGE"; fi
    if [ -n "$WORK" ]; then rm -rf -- "$WORK"; fi
}
trap cleanup EXIT

fail() {
    echo "Calcite install failed: $1" >&2
    exit 1
}

# A tag given in CALCITE_BUILD: letters, digits, dots, dashes and underscores.
valid_tag() {
    [[ "$1" =~ ^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$ && "$1" != *..* ]]
}

# What `latest` may resolve to: a nightly from main, nightly-YYYY-MM-DD or nightly-YYYY-MM-DD.N.
nightly_tag() {
    [[ "$1" =~ ^nightly-[0-9]{4}-[0-9]{2}-[0-9]{2}(\.[0-9]+)?$ ]]
}

case "$(uname -m)" in
    x86_64 | amd64) ASSET=calcite-linux-x64.tar.gz ;;
    aarch64 | arm64) ASSET=calcite-linux-arm64.tar.gz ;;
    *) fail "Calcite has no Linux build for $(uname -m)." ;;
esac

if [ "$BUILD" = latest ]; then
    TAG=$(curl -fsSL --retry 3 --max-time 30 https://calcitemc.com/api/releases.json |
        jq -r '.lines[0].tag | select(type == "string")' 2> /dev/null || true)
    if ! nightly_tag "$TAG"; then
        echo "calcitemc.com did not name the newest nightly, reading the release feed on GitHub instead."
        TAG=$(curl -fsSL --retry 3 --max-time 30 "$REPO/releases.atom" |
            grep -oE "href=\"$REPO/releases/tag/nightly-[0-9]{4}-[0-9]{2}-[0-9]{2}(\.[0-9]+)?\"" |
            head -n 1 | sed -e 's|.*/releases/tag/||' -e 's|"$||' || true)
    fi
    nightly_tag "$TAG" || fail "could not find the newest Calcite release."
else
    TAG="$BUILD"
    valid_tag "$TAG" || fail "CALCITE_BUILD is \"$TAG\", which is not a release tag. Use latest or a tag from $REPO/releases, such as nightly-2026-12-13."
fi

echo "Installing Calcite $TAG ($ASSET)"

WORK=$(mktemp -d)
URL="$REPO/releases/download/$TAG"

code=$(curl -sSL --retry 3 --max-time 60 -o "$WORK/SHA256SUMS" -w '%{http_code}' "$URL/SHA256SUMS" || true)
if [ "$code" = 404 ]; then
    fail "there is no Calcite release named $TAG. Use latest or a tag from $REPO/releases (nightlies are kept for 30 days)."
elif [ "$code" != 200 ]; then
    fail "could not download $URL/SHA256SUMS (HTTP $code)."
fi
curl -fsSL --retry 3 --max-time 600 -o "$WORK/$ASSET" "$URL/$ASSET" ||
    fail "release $TAG has no $ASSET."

grep -E "^[0-9a-f]{64}  $ASSET\$" "$WORK/SHA256SUMS" > "$WORK/sum" ||
    fail "SHA256SUMS of $TAG does not list $ASSET."
(cd "$WORK" && sha256sum --check --strict --quiet sum) ||
    fail "$ASSET does not match its SHA256 sum."

mkdir "$WORK/unpacked"
tar -xzf "$WORK/$ASSET" -C "$WORK/unpacked" --no-same-owner ||
    fail "could not unpack $ASSET."

# The release must hold exactly the known files, each a plain file.
expected=$(printf '%s\n' calcite "${FILES[@]/#/calcite/}" | sort)
found=$(cd "$WORK/unpacked" && find . -mindepth 1 | sed 's|^\./||' | sort)
if [ "$found" != "$expected" ]; then
    echo "Expected in $ASSET:" >&2
    printf '%s\n' "$expected" >&2
    echo "Found:" >&2
    printf '%s\n' "$found" >&2
    fail "$TAG is laid out differently from what this egg installs. Update the egg from $REPO/tree/main/docker/eggs."
fi
if [ ! -d "$WORK/unpacked/calcite" ] || [ -L "$WORK/unpacked/calcite" ]; then
    fail "calcite/ in $ASSET is not a folder."
fi
for f in "${FILES[@]}"; do
    if [ ! -f "$WORK/unpacked/calcite/$f" ] || [ -L "$WORK/unpacked/calcite/$f" ]; then
        fail "calcite/$f in $ASSET is not a plain file."
    fi
done

# Nothing in the server's folder changes until here. Each file is staged in a new folder of its
# own beside the server's files, then renamed over the old one, so the program and its library
# are replaced together and no existing file is touched but the ones replaced.
mkdir -p "$SERVER"
for f in "${FILES[@]}" .calcite-build calcite.properties; do
    if [ -d "$SERVER/$f" ] && [ ! -L "$SERVER/$f" ]; then
        fail "$SERVER/$f is a folder, where the install puts a file. Move it and reinstall."
    fi
done
STAGE=$(mktemp -d "$SERVER/.calcite-install.XXXXXXXX")
for f in "${FILES[@]}"; do
    cp "$WORK/unpacked/calcite/$f" "$STAGE/$f"
done
chmod 0755 "$STAGE/calcite"
printf '%s\n' "$TAG" > "$STAGE/.calcite-build"

# The panel's process is the server, and a reinstall is how it updates, so hot restart and
# auto-update are off. Written only on the first install, so later changes are kept.
if [ ! -e "$SERVER/calcite.properties" ] && [ ! -L "$SERVER/calcite.properties" ]; then
    cat > "$STAGE/calcite.properties" << 'EOF'
console-style=vanilla
heartbeat=false
profile-upload=false
auto-update=off
hot-restart=false
EOF
fi

for path in "$STAGE"/* "$STAGE"/.calcite-build; do
    mv -fT "$path" "$SERVER/$(basename "$path")"
done
rmdir "$STAGE"
STAGE=""

echo "Installed Calcite $TAG"
