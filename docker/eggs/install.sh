#!/bin/bash
# Installs or updates Calcite for the Pterodactyl and Pelican eggs. The panel runs it in the
# installer container with the server's files at /mnt/server. It replaces the program, its
# library and its notices, and nothing else: the world, the settings and the plugins stay.
#
# MINECRAFT_VERSION: `latest` (the newest nightly from main) or a Minecraft version Calcite has
# builds for, such as 26.3, which installs the newest build for that version. The versions come
# from the release list on calcitemc.com, so a new one needs no egg change.
# CALCITE_BUILD: `latest`, `release` for the newest stable release, or one release: a tag such as
# nightly-2026-12-13, or a stable release's number such as 1.0.0. All but `latest` are installed in
# place of what MINECRAFT_VERSION picks.
# CALCITE_CPU: `auto`, `standard` or `legacy`, for the x86-64 archive.
#
# Both eggs embed this file as their install script. After editing it, update them with
#   jq --indent 4 --rawfile s docker/eggs/install.sh '.scripts.installation.script = $s' <egg>
# written to a new file that then replaces the egg. CI checks they match.
set -euo pipefail

REPO=https://github.com/ellipog/calcite
RELEASES=https://calcitemc.com/api/releases.json
DOCS=https://calcitemc.com/docs/docker
SERVER=/mnt/server
BUILD="${CALCITE_BUILD:-latest}"
VERSION="${MINECRAFT_VERSION:-latest}"
CPU="${CALCITE_CPU-auto}"
FEED=""     # the release feed on GitHub, once read
LINES=""    # what version_lines found

# What a release's calcite/ folder may hold: the required files, and the optional ones that
# builds of maintenance branches such as 26.3 don't have. A release with anything else, or
# without a required file, fails the install and leaves the server as it was: a file this script
# doesn't know may be one Calcite needs, so a release that adds one comes with an egg update.
REQUIRED=(calcite LICENSE NOTICE README.txt)
OPTIONAL=(libwasmtime.so THIRD_PARTY.txt)
FILES=("${REQUIRED[@]}" "${OPTIONAL[@]}")

WORK=""     # downloads, outside the server's folder
STAGE=""    # the new files, in the server's folder
BACKUP=""   # the files they replace, in the server's folder
SWITCH=()   # the names the install puts in the server's folder
DROP=()     # optional files the release doesn't have, which the install takes out of it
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
    for f in "${DROP[@]}"; do
        if [ -e "$BACKUP/$f" ] || [ -L "$BACKUP/$f" ]; then
            mv -fT "$BACKUP/$f" "$SERVER/$f" || ok=false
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

# A stable release's tag, such as v1.0.0.
stable_tag() {
    [[ "$1" =~ ^v[0-9]{1,4}(\.[0-9]{1,4}){2}$ ]]
}

# The newest stable release's tag, or nothing: the first one in the release list on calcitemc.com,
# or else the one GitHub has as the latest, as the list goes without them when the site gets no
# answer from GitHub. `none` is that the list has none, and GitHub names none. As for
# `latest`, a list that doesn't parse as a whole counts as no list, and the tag is checked whole.
newest_stable() {
    local t latest
    t=$(curl -fsSL --retry 3 --max-time 30 "$RELEASES" |
        jq -rs 'if length == 1 and (.[0].lines | type) == "array" then .[0] else error end
            | .releases[0].tag // "none"
            | if type == "string" and test("\\A(none|v[0-9]{1,4}(\\.[0-9]{1,4}){2})\\z") then . else error end' \
            2> /dev/null) || t=""
    if ! stable_tag "$t"; then
        latest=$(curl -fsSL --retry 3 --max-time 30 "$REPO/releases/latest/download/nightly.json" |
            jq -rs 'if length == 1 then .[0].tag else empty end
                | select(type == "string" and test("\\Av[0-9]{1,4}(\\.[0-9]{1,4}){2}\\z"))' 2> /dev/null) || latest=""
        t=${latest:-$t}
    fi
    printf '%s\n' "$t"
}

# A Minecraft version as Calcite's releases name one, such as 26.3 or 1.21.11.
valid_version() {
    [[ "$1" =~ ^[0-9]{1,4}(\.[0-9]{1,4}){1,2}$ ]]
}

# The Minecraft version a release is for, from its nightly.json, or nothing. A file that isn't
# one JSON object counts as no file: jq prints what it read before an error, so its output is
# only used when it succeeds. The version is checked whole in jq, as Bash would drop a trailing
# line break or a NUL from it before valid_version sees it.
release_version() {
    local v
    v=$(curl -fsL --retry 3 --max-time 30 "$REPO/releases/download/$1/nightly.json" |
        jq -rs 'if length == 1 and (.[0] | type) == "object" and (.[0].minecraft | type) == "string"
                and (.[0].minecraft | test("\\A[0-9]{1,4}(\\.[0-9]{1,4}){1,2}\\z"))
            then .[0].minecraft else empty end' 2> /dev/null) || v=""
    if valid_version "$v"; then printf '%s\n' "$v"; fi
}

# The newest nightly from main in the release feed on GitHub, or nothing.
newest_in_feed() {
    printf '%s\n' "$FEED" |
        grep -oE "href=\"$REPO/releases/tag/nightly-[0-9]{4}-[0-9]{2}-[0-9]{2}(\.[0-9]+)?\"" |
        head -n 1 | sed -e 's|.*/releases/tag/||' -e 's|"$||' || true
}

# Each Minecraft version Calcite has builds for, as "<version> <tag of its newest build>", one a
# line: from the release list on calcitemc.com, else from the release feed on GitHub. There the
# newest nightly's nightly.json names main's version, and a maintenance branch's builds are
# <version>-YYYY-MM-DD (with .N for a later one that day) or, for older ones, nightly-<version>.
# The feed lists the newest first, so the first tag for a version is its newest build.
version_lines() {
    local lines v t
    # A list that doesn't parse as a whole, or is more than one JSON document, counts as no list.
    # Each version and tag is checked whole here, so one holding a line break or a space can't
    # make a line of its own.
    lines=$(curl -fsSL --retry 3 --max-time 30 "$RELEASES" |
        jq -rs 'if length == 1 then .[0] else empty end | .lines | arrays | .[] | objects
            | select((.version | type) == "string" and (.tag | type) == "string")
            | select((.version | test("\\A[0-9]{1,4}(\\.[0-9]{1,4}){1,2}\\z"))
                and (.tag | test("\\A[A-Za-z0-9][A-Za-z0-9._-]{0,99}\\z"))
                and (.tag | contains("..") | not))
            | "\(.version) \(.tag)"' 2> /dev/null) || lines=""
    LINES=""
    while read -r v t; do
        if valid_version "$v" && valid_tag "$t" && ! has_version "$v"; then LINES+="$v $t"$'\n'; fi
    done <<< "$lines"
    if [ -n "$LINES" ]; then return; fi
    echo "calcitemc.com did not list Calcite's Minecraft versions, reading the releases on GitHub instead."
    FEED=$(curl -fsSL --retry 3 --max-time 30 "$REPO/releases.atom" || true)
    t=$(newest_in_feed)
    if nightly_tag "$t"; then
        v=$(release_version "$t")
        if [ -n "$v" ]; then LINES+="$v $t"$'\n'; fi
    fi
    while read -r t; do
        v=${t#nightly-}
        v=${v%%-*}
        if valid_version "$v" && ! has_version "$v"; then LINES+="$v $t"$'\n'; fi
    done < <(printf '%s\n' "$FEED" |
        grep -oE "href=\"$REPO/releases/tag/(nightly-[0-9]{1,4}(\.[0-9]{1,4}){1,2}|[0-9]{1,4}(\.[0-9]{1,4}){1,2}-[0-9]{4}-[0-9]{2}-[0-9]{2}(\.[0-9]+)?)\"" |
        sed -e 's|.*/releases/tag/||' -e 's|"$||' || true)
    # A maintenance branch whose release named nightly-<version> has dropped out of the feed.
    if valid_version "$VERSION" && ! has_version "$VERSION" &&
        [ "$(release_version "nightly-$VERSION")" = "$VERSION" ]; then
        LINES+="$VERSION nightly-$VERSION"$'\n'
    fi
}

# The tag LINES has for the Minecraft version $1, or nothing. Versions compare as text, so 26.40
# is not 26.4.
version_tag() {
    awk -v v="$1" '($1 "") == (v "") { print $2; exit }' <<< "$LINES"
}

# Whether LINES has the Minecraft version $1.
has_version() {
    [ -n "$(version_tag "$1")" ]
}

case "$CPU" in
    auto | standard | legacy) ;;
    *) fail "CALCITE_CPU is \"$CPU\". Use auto, standard, or legacy." ;;
esac

supports_v3() {
    awk -F ': *' '
        $1 ~ /^flags[[:space:]]*$/ {
            seen = 1
            flags = " " $2 " "
            if (flags !~ / avx2 / || flags !~ / bmi1 / || flags !~ / bmi2 / ||
                flags !~ / fma / || flags !~ / movbe / || flags !~ / (lzcnt|abm) /) missing = 1
        }
        END { exit !seen || missing }
    ' /proc/cpuinfo 2> /dev/null
}

case "$(uname -m)" in
    x86_64 | amd64)
        ASSET=calcite-linux-x64.tar.gz
        if [ "$CPU" = legacy ]; then
            echo "Using the Legacy x86-64 build because CALCITE_CPU=legacy."
            ASSET=calcite-linux-x64-v2.tar.gz
        elif [ "$CPU" = auto ] && ! supports_v3; then
            echo "Using the Legacy x86-64 build because /proc/cpuinfo does not confirm x86-64-v3 support (including AVX2)."
            ASSET=calcite-linux-x64-v2.tar.gz
        fi
        ;;
    aarch64 | arm64) ASSET=calcite-linux-arm64.tar.gz ;;
    *) fail "Calcite has no Linux build for $(uname -m)." ;;
esac

if [ "$BUILD" != latest ]; then
    TAG="$BUILD"
    if [ "$BUILD" = release ]; then
        TAG=$(newest_stable)
        [ "$TAG" != none ] || fail "Calcite has no stable release yet. Use latest for the newest nightly."
        stable_tag "$TAG" || fail "could not find the newest stable Calcite release."
    elif stable_tag "v$BUILD"; then
        TAG="v$BUILD"
    fi
    valid_tag "$TAG" || fail "CALCITE_BUILD is \"$TAG\", which is not a release tag. Use latest, release, or a tag from $REPO/releases, such as nightly-2026-12-13."
    if [ "$VERSION" != latest ]; then
        echo "CALCITE_BUILD is $TAG, so it is installed and the Minecraft version ($VERSION) is not used."
    fi
elif [ "$VERSION" = latest ]; then
    # A list that doesn't parse as a whole, or is more than one JSON document, counts as no list.
    # The tag is checked whole in jq, as Bash would drop a trailing line break or a NUL from it
    # before nightly_tag sees it.
    TAG=$(curl -fsSL --retry 3 --max-time 30 "$RELEASES" |
        jq -rs 'if length == 1 then .[0] else empty end | .lines[0].tag
            | select(type == "string" and test("\\Anightly-[0-9]{4}-[0-9]{2}-[0-9]{2}(\\.[0-9]+)?\\z"))' \
            2> /dev/null) || TAG=""
    if ! nightly_tag "$TAG"; then
        echo "calcitemc.com did not name the newest nightly, reading the release feed on GitHub instead."
        FEED=$(curl -fsSL --retry 3 --max-time 30 "$REPO/releases.atom" || true)
        TAG=$(newest_in_feed)
    fi
    nightly_tag "$TAG" || fail "could not find the newest Calcite release."
else
    version_lines
    [ -n "$LINES" ] || fail "could not find which Minecraft versions Calcite has builds for."
    known=$(printf '%s' "$LINES" | cut -d ' ' -f 1 | sort -rV | paste -sd ' ' - | sed 's/ /, /g')
    TAG=""
    if valid_version "$VERSION"; then
        TAG=$(version_tag "$VERSION")
    fi
    [ -n "$TAG" ] || fail "Calcite has no build for Minecraft \"$VERSION\". Use latest or one of: $known."
    # The release says which version it's for. One that says another, or doesn't say, is refused.
    built_for=$(release_version "$TAG")
    if [ -z "$built_for" ]; then
        fail "could not read which Minecraft version $TAG is for from its nightly.json."
    fi
    if [ "$built_for" != "$VERSION" ]; then
        fail "$TAG is a build for Minecraft $built_for, not $VERSION."
    fi
    echo "Minecraft $VERSION: the newest build is $TAG"
fi

if stable_tag "$TAG"; then
    have=$(head -n 1 "$SERVER/.calcite-build" 2> /dev/null) || have=""
    if nightly_tag "$have"; then
        echo "This server has $have. $TAG may be older, and may not read everything that one saved. Back up the world before you start it."
    fi
fi

echo "Installing Calcite $TAG ($ASSET)"

WORK=$(mktemp -d)
URL="$REPO/releases/download/$TAG"

code=$(curl -sSL --retry 3 --max-time 60 -o "$WORK/SHA256SUMS" -w '%{http_code}' "$URL/SHA256SUMS" || true)
if [ "$code" = 404 ]; then
    fail "there is no Calcite release named $TAG. Use latest, release, or a tag from $REPO/releases (nightlies are kept for 30 days)."
elif [ "$code" != 200 ]; then
    fail "could not download $URL/SHA256SUMS (HTTP $code)."
fi
if [ "$ASSET" = calcite-linux-x64-v2.tar.gz ]; then
    legacy_unavailable="release $TAG has no Legacy archive ($ASSET). Choose a CALCITE_BUILD with a Legacy archive, or use CALCITE_CPU=standard only on an x86-64-v3 host."
    code=$(curl -sSL --retry 3 --max-time 600 -o "$WORK/$ASSET" -w '%{http_code}' "$URL/$ASSET") ||
        fail "could not download $URL/$ASSET."
    if [ "$code" = 404 ]; then fail "$legacy_unavailable"; fi
    if [ "$code" != 200 ]; then fail "could not download $URL/$ASSET (HTTP $code)."; fi
else
    curl -fsSL --retry 3 --max-time 600 -o "$WORK/$ASSET" "$URL/$ASSET" ||
        fail "release $TAG has no $ASSET."
fi

grep -E "^[0-9a-f]{64}  $ASSET\$" "$WORK/SHA256SUMS" > "$WORK/sum" ||
    fail "SHA256SUMS of $TAG does not list $ASSET."
(cd "$WORK" && sha256sum --check --strict --quiet sum) ||
    fail "$ASSET does not match its SHA256 sum."

# The archive is read before anything is unpacked. It must hold the folder calcite/, the
# required files in it and any of the optional ones, each a plain file, and nothing else: no
# other name, no link of either kind, no device or fifo, no absolute name and no `..`.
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
members=()
for f in "${FILES[@]}"; do
    if grep -qxF "calcite/$f" <<< "$names"; then members+=("calcite/$f"); fi
done
present=$(printf '%s\n' calcite/ "${members[@]}" | sort)
missing=()
for f in "${REQUIRED[@]}"; do
    if ! grep -qxF "calcite/$f" <<< "$names"; then missing+=("calcite/$f"); fi
done
if [ "$(printf '%s\n' "$names" | sort)" != "$present" ] || [ "${#missing[@]}" -gt 0 ]; then
    echo "Expected in $ASSET: calcite/ and" >&2
    printf '  %s\n' "${REQUIRED[@]/#/calcite/}" >&2
    echo "and optionally" >&2
    printf '  %s\n' "${OPTIONAL[@]/#/calcite/}" >&2
    echo "Found:" >&2
    while IFS= read -r m; do printf '  %s\n' "$m"; done <<< "$names" >&2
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
for m in "${members[@]}"; do
    f=${m#calcite/}
    if [ ! -f "$STAGE/$f" ] || [ -L "$STAGE/$f" ]; then
        fail "$m in $ASSET did not unpack as a plain file."
    fi
    SWITCH+=("$f")
done
for f in "${OPTIONAL[@]}"; do
    if [ ! -e "$STAGE/$f" ] && [ ! -L "$STAGE/$f" ]; then DROP+=("$f"); fi
done
chmod 0755 "$STAGE/calcite"
printf '%s\n' "$TAG" > "$STAGE/.calcite-build"
SWITCH+=(.calcite-build)

# Written only on the first install, so later changes are kept. A reinstall is how the egg
# updates, so auto-update starts off; a host can turn it on. Hot restarts, the heartbeat and
# profile upload keep Calcite's defaults (on). Under a panel Calcite already writes vanilla's log
# lines, which the panel reads for the done line; console-style=vanilla keeps them so.
if [ ! -e "$SERVER/calcite.properties" ] && [ ! -L "$SERVER/calcite.properties" ]; then
    cat > "$STAGE/calcite.properties" << 'EOF'
console-style=vanilla
auto-update=off
EOF
    SWITCH+=(calcite.properties)
elif [ -f "$SERVER/calcite.properties" ] && [ ! -L "$SERVER/calcite.properties" ]; then
    # Earlier versions of the egg turned these off on the first install.
    off=$(grep -xoE '(hot-restart|heartbeat|profile-upload)=false' "$SERVER/calcite.properties" |
        cut -d = -f 1 | paste -sd ' ' - || true)
    if [ -n "$off" ]; then
        echo "calcite.properties turns off: $off. To turn them on, remove those lines: $DOCS#pterodactyl-and-pelican"
    fi
fi

# Nothing in the server's folder has changed until here, and only the names in SWITCH and DROP
# change below. The old files are moved aside into a new folder, then the new ones are moved in.
# If the install stops between the first move and the last, cleanup puts the old files back
# (restore).
BACKUP=$(mktemp -d "$SERVER/.calcite-previous.XXXXXXXX")
SWITCHING=true
for f in "${SWITCH[@]}" "${DROP[@]}"; do
    if [ -e "$SERVER/$f" ] || [ -L "$SERVER/$f" ]; then
        mv -T "$SERVER/$f" "$BACKUP/$f" || fail "could not move $SERVER/$f aside."
    fi
done
for f in "${SWITCH[@]}"; do
    mv -T "$STAGE/$f" "$SERVER/$f" || fail "could not move the new $f into $SERVER."
done
SWITCHING=false

echo "Installed Calcite $TAG"
