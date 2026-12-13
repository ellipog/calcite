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

WORK=""     # downloads, outside the server's folder
STAGE=""    # the new files, in the server's folder
BACKUP=""   # the files they replace, in the server's folder
SWITCH=()   # the names the install puts in the server's folder
SWITCHING=false

# Puts the previous install back if the install stopped between moving the first of the old
# files aside and moving the last new one in, so the server is left with one release's files,
# never a mix.
restore() {
    local f ok=true
    echo "Putting the previous install back." >&2
    for f in "${SWITCH[@]}"; do
        if [ -e "$BACKUP/$f" ] || [ -L "$BACKUP/$f" ]; then
            mv -fT "$BACKUP/$f" "$SERVER/$f" || ok=false
        elif [ ! -e "$STAGE/$f" ] && [ ! -L "$STAGE/$f" ]; then
            # Moved in, where there was nothing before.
            rm -f -- "$SERVER/$f" || ok=false
        fi
    done
    $ok
}

cleanup() {
    trap '' INT TERM HUP
    if $SWITCHING && ! restore; then
        echo "Could not put every file back. The previous install's files are in $BACKUP." >&2
        BACKUP=""
    fi
    if [ -n "$BACKUP" ]; then rm -rf -- "$BACKUP"; fi
    if [ -n "$STAGE" ]; then rm -rf -- "$STAGE"; fi
    if [ -n "$WORK" ]; then rm -rf -- "$WORK"; fi
}
trap cleanup EXIT

fail() {
    echo "Calcite install failed: $1" >&2
    exit 1
}
trap 'fail "it was stopped."' INT TERM HUP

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

# The archive is read before anything is unpacked. It must hold the folder calcite/ and the
# known files in it, each a plain file, and nothing else: no other name, no link of either kind,
# no device or fifo, no absolute name and no `..`.
members=("${FILES[@]/#/calcite/}")
expected=$(printf '%s\n' calcite/ "${members[@]}" | sort)
kinds=$(tar -tvzPf "$WORK/$ASSET" | cut -c 1) || fail "could not read $ASSET."
names=$(tar -tzPf "$WORK/$ASSET") || fail "could not read $ASSET."
[ "$(printf '%s\n' "$kinds" | wc -l)" = "$(printf '%s\n' "$names" | wc -l)" ] ||
    fail "could not read $ASSET."
while IFS= read -r entry; do
    kind=${entry:0:1}
    name=${entry:2}
    case "$name" in
        /* | .. | ../* | */.. | */../*) fail "$name in $ASSET is outside calcite/." ;;
    esac
    case "$kind:$name" in
        d:calcite/) ;;
        -:calcite/?*) ;;
        *) fail "$name in $ASSET is not a plain file (tar lists it as type $kind)." ;;
    esac
done < <(paste -d ' ' <(printf '%s\n' "$kinds") <(printf '%s\n' "$names"))
if [ "$(printf '%s\n' "$names" | sort)" != "$expected" ]; then
    echo "Expected in $ASSET:" >&2
    printf '%s\n' "$expected" >&2
    echo "Found:" >&2
    printf '%s\n' "$names" >&2
    fail "$TAG is laid out differently from what this egg installs. Update the egg from $REPO/tree/main/docker/eggs."
fi

mkdir -p "$SERVER"
for f in "${FILES[@]}" .calcite-build calcite.properties; do
    if [ -d "$SERVER/$f" ] && [ ! -L "$SERVER/$f" ]; then
        fail "$SERVER/$f is a folder, where the install puts a file. Move it and reinstall."
    fi
done

# The new files go to a new folder beside the server's files, on the same filesystem, so each
# move into place below is a rename.
STAGE=$(mktemp -d "$SERVER/.calcite-install.XXXXXXXX")
tar -xzf "$WORK/$ASSET" -C "$STAGE" --strip-components=1 --no-same-owner --no-same-permissions \
    "${members[@]}" || fail "could not unpack $ASSET."
for f in "${FILES[@]}"; do
    if [ ! -f "$STAGE/$f" ] || [ -L "$STAGE/$f" ]; then
        fail "calcite/$f in $ASSET did not unpack as a plain file."
    fi
done
chmod 0755 "$STAGE/calcite"
printf '%s\n' "$TAG" > "$STAGE/.calcite-build"
SWITCH=("${FILES[@]}" .calcite-build)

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
    SWITCH+=(calcite.properties)
fi

# Nothing in the server's folder has changed until here, and only the names in SWITCH change
# below. The old files are moved aside into a new folder, then the new ones are moved in. If the
# install stops between the first move and the last, cleanup puts the old files back (restore).
BACKUP=$(mktemp -d "$SERVER/.calcite-previous.XXXXXXXX")
SWITCHING=true
for f in "${SWITCH[@]}"; do
    if [ -e "$SERVER/$f" ] || [ -L "$SERVER/$f" ]; then
        mv -T "$SERVER/$f" "$BACKUP/$f" || fail "could not move $SERVER/$f aside."
    fi
done
for f in "${SWITCH[@]}"; do
    mv -T "$STAGE/$f" "$SERVER/$f" || fail "could not move the new $f into $SERVER."
done
SWITCHING=false

echo "Installed Calcite $TAG"
