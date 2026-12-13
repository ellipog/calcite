#!/bin/bash
# Installs or updates Calcite for the Pterodactyl and Pelican eggs. The panel runs it in the
# installer container with the server's files at /mnt/server. It replaces the program and its
# library and keeps the world, the settings and the plugins.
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

fail() {
    echo "Calcite install failed: $1" >&2
    exit 1
}

# A release tag: letters, digits, dots, dashes and underscores, as nightly.yml makes them.
valid_tag() {
    [[ "$1" =~ ^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$ && "$1" != *..* ]]
}

case "$(uname -m)" in
    x86_64 | amd64) ASSET=calcite-linux-x64.tar.gz ;;
    aarch64 | arm64) ASSET=calcite-linux-arm64.tar.gz ;;
    *) fail "Calcite has no Linux build for $(uname -m)." ;;
esac

if [ "$BUILD" = latest ]; then
    TAG=$(curl -fsSL --retry 3 --max-time 30 https://calcitemc.com/api/releases.json | jq -r '.lines[0].tag // empty' || true)
    if ! valid_tag "$TAG"; then
        echo "calcitemc.com did not answer, reading the release feed on GitHub instead."
        TAG=$(curl -fsSL --retry 3 --max-time 30 "$REPO/releases.atom" |
            grep -oE "href=\"$REPO/releases/tag/nightly-[0-9]{4}-[0-9]{2}-[0-9]{2}(\.[0-9]+)?\"" |
            head -n 1 | sed -e 's|.*/releases/tag/||' -e 's|"$||' || true)
    fi
    valid_tag "$TAG" || fail "could not find the newest Calcite release."
else
    TAG="$BUILD"
    valid_tag "$TAG" || fail "CALCITE_BUILD is \"$TAG\", which is not a release tag. Use latest or a tag from $REPO/releases, such as nightly-2026-12-13."
fi

echo "Installing Calcite $TAG ($ASSET)"

WORK=$(mktemp -d)
trap 'rm -rf -- "$WORK"' EXIT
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

tar -xzf "$WORK/$ASSET" -C "$WORK"
[ -f "$WORK/calcite/calcite" ] || fail "$ASSET has no calcite/calcite."

mkdir -p "$SERVER"
# Each file goes in under a new name first, so an interrupted copy never leaves half a program.
for path in "$WORK/calcite"/*; do
    name=$(basename "$path")
    if [ -f "$path" ]; then
        cp -f "$path" "$SERVER/.$name.new"
        mv -f "$SERVER/.$name.new" "$SERVER/$name"
    else
        cp -rf "$path" "$SERVER/"
    fi
done
chmod 0755 "$SERVER/calcite"
printf '%s\n' "$TAG" > "$SERVER/.calcite-build"

# The panel's process is the server, and a reinstall is how it updates, so hot restart and
# auto-update are off. Written only on the first install, so later changes are kept.
if [ ! -e "$SERVER/calcite.properties" ]; then
    cat > "$SERVER/calcite.properties" << 'EOF'
console-style=vanilla
heartbeat=false
profile-upload=false
auto-update=off
hot-restart=false
EOF
fi

echo "Installed Calcite $TAG"
