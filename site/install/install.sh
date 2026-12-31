#!/bin/sh
# Installs a Calcite server on Linux:
#
#     curl -fsSL https://calcitemc.com/install.sh | sh
#     curl -fsSL https://calcitemc.com/install-stable.sh | sh
#
# The first gets the newest nightly from github.com/ellipog/calcite, or with --release the newest
# stable release. The second gets the newest stable release, or with --nightly the newest nightly.
# Both are this file, with another DEFAULT_CHANNEL (site/src/lib/install.ts).
#
# It checks the download's SHA-256, asks a few questions (the build, the server's name, who may
# join, Minecraft's EULA) and can keep the server running in the background with systemd. As a
# normal user everything goes in ~/calcite. As root it makes a user `calcite` with no login, puts
# the server in /opt/calcite and runs it as that user. The server's user can write in that folder,
# so root only ever writes there as that user, and root's command for the service is outside it, in
# /usr/local/bin.
#
# Run the first again to update the program. A server on a stable release gets the next one, and
# one on a nightly the newest nightly. The world, the settings, the player lists and the plugins
# are never replaced. `manage uninstall` in the server's folder (`calcite uninstall` as root) takes
# the program and the service away again and leaves those.
#
# Options go after `sh -s --`, such as:
#
#     curl -fsSL https://calcitemc.com/install.sh | sh -s -- --release
#
# --help lists them.
set -eu

usage() {
    cat << 'EOF'
Installs a Calcite server, a Minecraft: Java Edition server.

  --dir DIR          The folder to install in (~/calcite, or /opt/calcite as root)
  --nightly          The newest nightly, which is what a new server gets from install.sh
  --release          The newest stable release, which is what install-stable.sh gets
  --build TAG        One build, such as nightly-2026-12-21 or 1.0.0, in place of the newest
  --cpu KIND         auto, standard or legacy (for x86-64 processors without AVX2)
  --set KEY=VALUE    A server.properties setting for a new server, such as max-players=8.
                     Repeat it for more
  --calcite-set KEY=VALUE
                     The same for calcite.properties
  --op NAME          A player who may join and use every command. Repeat it for more
  --allow NAME       A player who may join; turns the whitelist on. Repeat it for more
  --accept-eula      You agree to Minecraft's EULA (https://aka.ms/MinecraftEULA)
  --service          Run it in the background with systemd, without asking
  --no-service       Don't, without asking
  --name NAME        The service's name (calcite), for a second server on one machine
  --no-start         Don't start the server at the end
  --yes              Ask nothing. Minecraft's EULA still needs --accept-eula, and a service
                     needs --service (as root there always is one)
  --help             Show this

Without --set server-port, a new server takes port 25565, or the next free one.
EOF
}

REPO=https://github.com/ellipog/calcite
# Where the release list and the downloads come from. Set these for a mirror or a test.
RELEASES="${CALCITE_RELEASES:-https://calcitemc.com/api/releases.json}"
DOWNLOADS="${CALCITE_DOWNLOADS:-$REPO/releases/download}"
LATEST="${CALCITE_LATEST:-$REPO/releases/latest/download/nightly.json}"
PROFILES="${CALCITE_PROFILES:-https://api.mojang.com/users/profiles/minecraft}"
EULA_LINK=https://aka.ms/MinecraftEULA
DOCS=https://calcitemc.com/docs
# What an install puts in the server's folder. Only these are ever replaced or removed. The last has
# the tag of the build that's installed, which the server keeps up to date.
PROGRAM="calcite libwasmtime.so LICENSE NOTICE README.txt THIRD_PARTY.txt manage .calcite-build"

DIR=""
BUILD=""
# What to install when no option says. The site serves this as release in install-stable.sh.
DEFAULT_CHANNEL=""
CHANNEL=""   # release or nightly, once known
RELEASE=""   # the newest stable release's tag, once looked up
LISTED=""    # whether the release list came, once asked for
CPU=auto
SERVICE=ask
NAME=calcite
START=true
ASK=true
AGREED=false
SETS=""      # server.properties lines given with --set, one a line
CALCITE_SETS=""
OPS=""       # names, separated by spaces
ALLOWED=""
WORK=""      # downloads, outside the server's folder
OLD=""       # the program files an update replaces, while it does
STAGE=""     # the new program files, in the server's folder until they're in place
SWITCHING=false
ROOT=false
UPDATE=false # whether the folder has the program already
MINECRAFT=""
NL='
'

if [ -t 1 ] && [ -z "${NO_COLOR:-}" ] && [ "${TERM:-dumb}" != dumb ]; then
    BOLD=$(printf '\033[1m') GREEN=$(printf '\033[32m') RED=$(printf '\033[31m') OFF=$(printf '\033[0m')
else
    BOLD="" GREEN="" RED="" OFF=""
fi

say() { printf '%s\n' "$*"; }
title() { printf '\n%s%s%s\n' "$BOLD" "$*" "$OFF"; }
did() { printf '%s+%s %s\n' "$GREEN" "$OFF" "$*"; }
fail() {
    printf '%sCalcite install failed:%s %s\n' "$RED" "$OFF" "$1" >&2
    exit 1
}

cleanup() {
    trap '' INT TERM HUP
    set +e
    if $SWITCHING; then
        say "Putting the previous program back." >&2
        for f in $PROGRAM; do
            if [ -e "$OLD/$f" ]; then
                own mv -f "$OLD/$f" "$DIR/$f" || say "Could not put $f back. It is in $OLD." >&2
            fi
        done
        own rmdir "$OLD" 2> /dev/null || true
    elif [ -n "$OLD" ]; then
        own rm -rf -- "$OLD"
    fi
    if [ -n "$STAGE" ]; then own rm -rf -- "$STAGE"; fi
    if [ -n "$WORK" ]; then rm -rf -- "$WORK"; fi
}

# Runs a command that writes in the server's folder, as the user the server runs as.
own() { if $ROOT; then runuser -u calcite -- "$@"; else "$@"; fi; }
# Writes standard input to the file $1 there.
own_file() { own tee "$1" > /dev/null; }

has() { command -v "$1" > /dev/null 2>&1; }

# Downloads $1 to the file $2.
fetch() {
    if has curl; then
        curl -fsSL --proto-redir =https --retry 3 --max-time 600 -o "$2" "$1"
    else
        wget -q --tries=3 --timeout=60 -O "$2" "$1"
    fi
}

# Asks $1 on the terminal and puts the answer, or $2 when it's empty, in ANSWER. $3 says what to
# type, where that isn't plain. Piped into sh, the script itself is standard input, so answers are
# read from /dev/tty.
ask() {
    if [ -n "${3:-}" ]; then
        printf '\n%s\n  %s: ' "$1" "$3" > /dev/tty
    else
        printf '\n%s\n  Type it, or press Enter for %s%s%s: ' "$1" "$BOLD" "$2" "$OFF" > /dev/tty
    fi
    ANSWER=""
    IFS= read -r ANSWER < /dev/tty || fail "the terminal closed before an answer."
    ANSWER=$(printf '%s' "$ANSWER" | tr -d '\000-\037\177')
    if [ -z "$ANSWER" ]; then ANSWER=$2; fi
}

# Asks a yes or no question; $2 is what Enter means.
yes_no() {
    while :; do
        if [ "$2" = y ]; then default=yes; else default=no; fi
        printf '\n%s\n  Type yes or no, or press Enter for %s%s%s: ' "$1" "$BOLD" "$default" "$OFF" > /dev/tty
        IFS= read -r ANSWER < /dev/tty || fail "the terminal closed before an answer."
        case "${ANSWER:-$2}" in
            [Yy] | [Yy][Ee][Ss]) return 0 ;;
            [Nn] | [Nn][Oo]) return 1 ;;
        esac
    done
}

# Asks until the answer is one of the words in $3.
choose() {
    while :; do
        ask "$1 ($(printf '%s' "$3" | sed 's/ /, /g'))" "$2"
        for c in $3; do
            if [ "$ANSWER" = "$c" ]; then return; fi
        done
        say "Please type one of: $3"
    done
}

# Asks until the answer is a whole number from $3 to $4.
number() {
    while :; do
        ask "$1" "$2"
        case "$ANSWER" in
            *[!0-9]* | "" | ??????*) ;;
            *) if [ "$ANSWER" -ge "$3" ] && [ "$ANSWER" -le "$4" ]; then return; fi ;;
        esac
        say "Please type a number from $3 to $4."
    done
}

valid_player() {
    case "$1" in
        "" | *[!A-Za-z0-9_]* | ?????????????????*) return 1 ;;
    esac
}

valid_setting() {
    case "$1" in
        *[[:cntrl:]]*) return 1 ;;
        *=*) ;;
        *) return 1 ;;
    esac
    case "${1%%=*}" in "" | *[!a-z0-9.-]*) return 1 ;; esac
}

# Whether SETS has the key $1.
set_already() { case "$NL$SETS" in *"$NL$1="*) return 0 ;; *) return 1 ;; esac; }

# Adds `key=value` ($1, $2) to SETS, the value escaped as a properties file reads it. A key
# given with --set wins over an answer.
put() {
    if set_already "$1"; then return; fi
    SETS="$SETS$1=$(printf '%s' "$2" | sed -e 's/\\/\\\\/g' -e 's/^ /\\ /')$NL"
}

parse() {
    while [ "$#" -gt 0 ]; do
        case "$1" in
            --dir | --build | --cpu | --set | --calcite-set | --op | --allow | --name)
                if [ "$#" -lt 2 ]; then fail "$1 needs a value. --help lists the options."; fi
                ;;
        esac
        case "$1" in
            --dir) DIR=$2; shift ;;
            --build) BUILD=$2; shift ;;
            --release) [ "$CHANNEL" != nightly ] || fail "pick one of --release and --nightly."; CHANNEL=release ;;
            --nightly) [ "$CHANNEL" != release ] || fail "pick one of --release and --nightly."; CHANNEL=nightly ;;
            --cpu) CPU=$2; shift ;;
            --set)
                valid_setting "$2" || fail "--set takes KEY=VALUE, not \"$2\"."
                put "${2%%=*}" "${2#*=}"
                shift
                ;;
            --calcite-set)
                valid_setting "$2" || fail "--calcite-set takes KEY=VALUE, not \"$2\"."
                CALCITE_SETS="$CALCITE_SETS${2%%=*}=$(printf '%s' "${2#*=}" | sed -e 's/\\/\\\\/g' -e 's/^ /\\ /')$NL"
                shift
                ;;
            --op) valid_player "$2" || fail "\"$2\" isn't a Minecraft name."; OPS="$OPS $2"; shift ;;
            --allow) valid_player "$2" || fail "\"$2\" isn't a Minecraft name."; ALLOWED="$ALLOWED $2"; shift ;;
            --accept-eula) AGREED=true ;;
            --service) SERVICE=yes ;;
            --no-service) SERVICE=no ;;
            --name) NAME=$2; shift ;;
            --no-start) START=false ;;
            --yes | -y) ASK=false ;;
            --help | -h) usage; exit 0 ;;
            *) fail "there's no option $1. --help lists them." ;;
        esac
        shift
    done
    case "$CPU" in auto | standard | legacy) ;; *) fail "--cpu is auto, standard or legacy." ;; esac
    case "$NAME" in "" | -* | *[!A-Za-z0-9_-]*) fail "--name takes letters, digits, - and _." ;; esac
}

# A release tag: nightly-YYYY-MM-DD (with .N for a later one that day), VERSION-YYYY-MM-DD,
# nightly-VERSION, or vX.Y.Z for a stable release.
valid_tag() {
    case "$1" in *"$NL"*) return 1 ;; esac
    printf '%s\n' "$1" | grep -qE '^(nightly|[0-9]{1,4}(\.[0-9]{1,4}){1,2})-[0-9]{4}-[0-9]{2}-[0-9]{2}(\.[0-9]+)?$|^nightly-[0-9]{1,4}(\.[0-9]{1,4}){1,2}$|^v[0-9]{1,4}(\.[0-9]{1,4}){2}$'
}

# Whether the release list on calcitemc.com is in releases.json. It's downloaded once.
has_list() {
    if [ -z "$LISTED" ]; then
        if fetch "$RELEASES" "$WORK/releases.json" 2> /dev/null; then LISTED=yes; else LISTED=no; fi
    fi
    [ "$LISTED" = yes ]
}

# The first stable release's tag in the file $1, or nothing.
release_in() { grep -oE '"tag": *"v[0-9]{1,4}(\.[0-9]{1,4}){2}"' "$1" | head -n 1 | sed 's/.*"\(v[^"]*\)"/\1/'; }

# The newest stable release, in RELEASE, or nothing when there's none: the first one in the release
# list, or else the one GitHub has as the latest, as the list goes without them when the site gets
# no answer from GitHub.
newest_release() {
    RELEASE=""
    if has_list; then RELEASE=$(release_in "$WORK/releases.json") || RELEASE=""; fi
    if [ -z "$RELEASE" ] && fetch "$LATEST" "$WORK/latest.json" 2> /dev/null; then
        RELEASE=$(release_in "$WORK/latest.json") || RELEASE=""
    fi
}

# When main was last taken into the build $1, as YYYYMMDDHHMMSS, or nothing. Builds from before that
# was written down came from main itself.
main_time() {
    fetch "$DOWNLOADS/$1/nightly.json" "$WORK/time.json" 2> /dev/null || return 0
    for key in base committed; do
        t=$(grep -oE "\"$key\": *\"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:]{8}Z\"" "$WORK/time.json" | head -n 1 | sed -e 's/.*"\([^"]*\)"$/\1/' -e 's/[^0-9]//g') || t=""
        if [ -n "$t" ]; then
            printf '%s' "$t"
            return 0
        fi
    done
}

# A stable release's version as a number that goes up with it.
version_number() { printf '%s\n' "${1#v}" | awk -F . '{ printf "%d%04d%04d", $1, $2, $3 }'; }

# For a stable release in BUILD: when the server has a build that's newer, or may be, the older one
# may not read everything that one saved. It asks then, or says so if someone named the build or its
# kind, or else stops.
check_older() {
    than="is older than"
    case "$BUILD,$have" in
        v*,v*) if [ "$(version_number "$BUILD")" -ge "$(version_number "$have")" ]; then return; fi ;;
        v*,?*)
            ours=$(main_time "$have")
            theirs=$(main_time "$BUILD")
            if [ -z "$ours" ]; then
                # Nightlies are deleted after 30 days. It's from no later than the day in its name.
                than="may be older than"
                ours=$(printf '%s\n' "$have" | sed -nE 's/^.*-([0-9]{4})-([0-9]{2})-([0-9]{2})(\.[0-9]+)?$/\1\2\3235959/p')
            fi
            if [ -z "$theirs" ]; then than="may be older than"; fi
            if [ -n "$ours" ] && [ -n "$theirs" ] && [ "$ours" -le "$theirs" ]; then return; fi
            ;;
        *) return ;;
    esac
    older="Calcite ${BUILD#v} $than ${have#v}, which this server runs, and may not read everything it saved."
    if $ASK; then
        yes_no "$older Install it anyway? Back up the world first" n || fail "nothing was changed. For the newest nightly, use --nightly."
    elif $asked; then
        say "$older"
    else
        fail "$older Nothing was changed. Wait for the next stable release, or use --release to install this one anyway."
    fi
}

# Which build to install, in BUILD. --build, --release and --nightly say so. Otherwise a server goes
# on with the kind its settings name, or that it has now, and a new one is asked about.
pick_build() {
    have="" follows="" asked=true
    if $UPDATE && [ -f "$DIR/.calcite-build" ]; then have=$(head -n 1 "$DIR/.calcite-build" 2> /dev/null) || have=""; fi
    valid_tag "$have" || have=""
    if [ -n "$BUILD" ]; then
        # 1.0.0 is as good as v1.0.0.
        if valid_tag "v$BUILD"; then BUILD=v$BUILD; fi
        valid_tag "$BUILD" || fail "\"$BUILD\" isn't a release. They're listed at $REPO/releases."
        check_older
        return
    fi
    if [ -f "$DIR/calcite.properties" ]; then
        # The last line counts, as it does for the server.
        follows=$(sed -nE 's/^[[:space:]]*update-channel[[:space:]]*[=:[:space:]][[:space:]]*([^[:space:]]*)[[:space:]]*$/\1/p' "$DIR/calcite.properties" 2> /dev/null | tail -n 1) || follows=""
        case "$follows" in release | nightly) ;; *) follows="" ;; esac
    fi
    if [ -n "$CHANNEL" ]; then
        if [ -n "$follows" ] && [ "$follows" != "$CHANNEL" ]; then
            say "update-channel=$follows in $DIR/calcite.properties is what the server's own updates go by. To change that too, type in its console: update channel $CHANNEL"
        fi
    elif [ -n "$follows" ]; then
        CHANNEL=$follows asked=false
    elif $UPDATE; then
        CHANNEL=nightly asked=false
        case "$have" in v*) CHANNEL=release ;; esac
    elif $ASK; then
        newest_release
        # Until there's a stable release there's nothing to pick.
        if [ -n "$RELEASE" ]; then
            choose "Which builds should it run? A nightly comes out every day, with everything new. A stable one, now ${RELEASE#v}, comes out about once a week, after a time with only fixes" nightly "nightly stable"
            if [ "$ANSWER" = stable ]; then CHANNEL=release; fi
        fi
    fi
    if [ "$CHANNEL" != release ]; then
        newest
        return
    fi
    newest_release
    if [ -z "$RELEASE" ]; then
        [ "$LISTED" = yes ] || fail "could not find the newest stable release. Check this machine's internet connection."
        fail "there's no stable release yet. For the newest nightly, use --nightly."
    fi
    BUILD=$RELEASE
    check_older
}

# The newest nightly: the first tag in the release list, which has the newest line first, or else
# in the release feed on GitHub.
newest() {
    if has_list; then
        BUILD=$(grep -oE '"tag": *"nightly-[0-9]{4}-[0-9]{2}-[0-9]{2}(\.[0-9]+)?"' "$WORK/releases.json" | head -n 1 | sed 's/.*"\(nightly[^"]*\)"/\1/') || BUILD=""
    fi
    if [ -z "$BUILD" ] && fetch "$REPO/releases.atom" "$WORK/releases.atom" 2> /dev/null; then
        BUILD=$(grep -oE 'releases/tag/nightly-[0-9]{4}-[0-9]{2}-[0-9]{2}(\.[0-9]+)?' "$WORK/releases.atom" | head -n 1 | sed 's|.*/||') || BUILD=""
    fi
    [ -n "$BUILD" ] || fail "could not find the newest build. Check this machine's internet connection."
}

# Whether /proc/cpuinfo confirms the x86-64-v3 instructions the Standard build uses.
supports_v3() {
    awk -F ': *' '
        $1 ~ /^flags[[:space:]]*$/ {
            seen = 1
            flags = " " $2 " "
            if (flags !~ / avx2 / || flags !~ / bmi1 / || flags !~ / bmi2 / || flags !~ / fma / ||
                flags !~ / movbe / || flags !~ / (lzcnt|abm) /) missing = 1
        }
        END { exit !seen || missing }
    ' /proc/cpuinfo 2> /dev/null
}

# A folder for the downloads. The new program is tried from it, and some systems let nothing run
# from /tmp.
make_work() {
    WORK=$(mktemp -d)
    printf '#!/bin/sh\n' > "$WORK/try"
    chmod 0755 "$WORK/try"
    if ! "$WORK/try" 2> /dev/null; then
        rm -rf -- "$WORK"
        if $ROOT; then WORK=$(mktemp -d /opt/.calcite-install.XXXXXX); else WORK=$(mktemp -d "$HOME/.calcite-install.XXXXXX"); fi
    fi
}

pick_archive() {
    [ "$(uname -s)" = Linux ] || fail "this script is for Linux. On macOS or Windows see $DOCS/start."
    case "$(uname -m)" in
        x86_64 | amd64)
            ASSET=calcite-linux-x64.tar.gz
            if [ "$CPU" = legacy ] || { [ "$CPU" = auto ] && ! supports_v3; }; then ASSET=calcite-linux-x64-v2.tar.gz; fi
            ;;
        aarch64 | arm64) ASSET=calcite-linux-arm64.tar.gz ;;
        *) fail "Calcite has no Linux build for $(uname -m)." ;;
    esac
}

# Installs what $1 names with this system's package manager, after asking. $1 is said to be
# missing; $2 is its packages for apt, $3 for dnf and yum, $4 for zypper, $5 for pacman and $6 for
# xbps.
install_packages() {
    refresh="" command=""
    if has apt-get; then refresh="apt-get update" command="apt-get install -y $2"
    elif has dnf; then command="dnf install -y $3"
    elif has yum; then command="yum install -y $3"
    elif has zypper; then command="zypper --non-interactive install $4"
    elif has pacman; then command="pacman -Sy --needed --noconfirm $5"
    elif has xbps-install; then command="xbps-install -Sy $6"
    fi
    if [ -z "$command" ]; then fail "this needs $1. Install it with your package manager and run this again."; fi
    if ! $ROOT; then
        if ! has sudo; then fail "this needs $1. As root, run: $command"; fi
        command="sudo $command"
        if [ -n "$refresh" ]; then refresh="sudo $refresh"; fi
    fi
    if ! $ASK || ! yes_no "This needs $1, which this system doesn't have. Install it now with \"$command\"?" y; then
        fail "this needs $1. Install it with: $command"
    fi
    # shellcheck disable=SC2086 # the words of the commands
    if [ -n "$refresh" ]; then $refresh < /dev/tty || fail "could not install $1."; fi
    # shellcheck disable=SC2086
    $command < /dev/tty || fail "could not install $1."
}

need_tools() {
    missing=""
    for tool in tar gzip awk find; do has "$tool" || missing="$missing $tool"; done
    if ! has curl && ! has wget; then missing="$missing curl"; fi
    if [ -n "$missing" ]; then
        missing=${missing# }
        packages=$(printf '%s' "$missing" | sed -e 's/awk/gawk/' -e 's/find/findutils/')
        install_packages "$missing" "$packages ca-certificates" "$packages" "$packages" "$packages" "$packages"
    fi
    for tool in sha256sum sed grep mktemp; do has "$tool" || fail "this needs the program $tool. Install it and run this again."; done
}

has_libcurl() {
    for d in /lib /usr/lib /lib64 /usr/lib64 /usr/local/lib /lib/*-linux-gnu /usr/lib/*-linux-gnu; do
        if [ -e "$d/libcurl.so.4" ]; then return 0; fi
    done
    { ldconfig -p || /sbin/ldconfig -p; } 2> /dev/null | grep -q 'libcurl\.so\.4 '
}

# The server makes its HTTPS requests with the system's libcurl, so it can't start without it.
# The builds are for glibc in its usual place. Systems with musl, such as Alpine, can't run them,
# nor can NixOS, which keeps its libraries elsewhere.
need_glibc() {
    if [ -e /etc/NIXOS ]; then fail "NixOS can't run this build as it is. Package it with Nix, or use Docker: $DOCS/docker"; fi
    for l in /lib/ld-musl-*; do
        if [ -e "$l" ] && ! ls /lib*/ld-linux-* > /dev/null 2>&1; then fail "this system uses musl instead of glibc, as Alpine does, and Calcite has no build for it. Docker works here: $DOCS/docker"; fi
    done
}

need_libcurl() {
    if has_libcurl; then return; fi
    library=libcurl4
    if has apt-cache && apt-cache show libcurl4t64 > /dev/null 2>&1; then library=libcurl4t64; fi
    install_packages "the library libcurl" "$library ca-certificates" "libcurl ca-certificates" "libcurl4 ca-certificates-mozilla" "curl ca-certificates" "libcurl ca-certificates"
    has_libcurl || fail "libcurl.so.4 still isn't there after installing it."
}

# Takes the folder $1 as DIR. If the server can't go there, says why in PROBLEM and returns 1.
take_folder() {
    DIR=$1
    # shellcheck disable=SC2088 # a ~ typed as an answer, which no shell has expanded
    case "$DIR" in "~") DIR=${HOME:?} ;; "~/"*) DIR=${HOME:?}/${DIR#??} ;; esac
    case "$DIR" in /*) ;; *) DIR=$(pwd)/$DIR ;; esac
    while :; do case "$DIR" in */ | */.) DIR=${DIR%/*} ;; *) break ;; esac; done
    PROBLEM=""
    case "$DIR" in
        *[!A-Za-z0-9._/@+-]* | */../* | */..) PROBLEM="The path can only have letters, digits and . _ - / in it, not \"$DIR\"." ;;
        "" | /bin | /boot | /dev | /etc | /home | /lib | /opt | /proc | /root | /run | /sbin | /srv | /sys | /tmp | /usr | /var) PROBLEM="\"$DIR\" is a system folder. Pick a new one inside it." ;;
        /root/*) if $ROOT; then PROBLEM="The server runs as its own user, which can't open /root. Pick a folder such as /opt/calcite."; fi ;;
    esac
    if [ -n "$PROBLEM" ]; then return 1; fi
    if $ROOT; then COMMAND=/usr/local/bin/$NAME; else COMMAND=$DIR/manage; fi
    UPDATE=false
    if [ -d "$DIR" ]; then
        if [ -f "$DIR/calcite" ]; then
            UPDATE=true
        elif [ -f "$DIR/calcite.properties" ] || grep -qs '^#Calcite adds' "$DIR/server.properties"; then
            : # the world and settings an uninstall left
        elif [ -n "$(ls -A "$DIR" 2> /dev/null)" ] || [ ! -r "$DIR" ]; then
            PROBLEM="$DIR already has files in it that this script didn't put there. Pick an empty or new folder. To bring a world with you, copy it in after the install."
        fi
    elif [ -e "$DIR" ]; then
        PROBLEM="$DIR is a file, not a folder."
    fi
    if [ -z "$PROBLEM" ] && ! $ROOT; then
        # The nearest folder that's there already is the one that has to be writable.
        up=$DIR
        while [ ! -d "$up" ]; do up=$(dirname "$up"); done
        if [ ! -w "$up" ]; then PROBLEM="You can't write in $up. Pick a folder in your home, $HOME."; fi
    fi
    if [ -z "$PROBLEM" ] && [ -e "$COMMAND" ] && ! grep -qF 'Runs the Calcite server in' "$COMMAND"; then PROBLEM="There's already another program at $COMMAND."; fi
    [ -z "$PROBLEM" ]
}

pick_folder() {
    if $ROOT; then
        has runuser || fail "as root this needs the program runuser, from util-linux."
        { has systemctl && [ -d /run/systemd/system ]; } || fail "as root this needs systemd, to run the server as a user of its own. Without systemd, run it as a normal user."
        if [ "$SERVICE" = no ]; then fail "as root the server always runs as a service. Run this as a normal user to go without one."; fi
        SERVICE=yes
        default=/opt/$NAME
    else
        default=${HOME:?HOME is not set}/$NAME
    fi
    if [ -n "$DIR" ] || ! $ASK; then
        take_folder "${DIR:-$default}" || fail "$PROBLEM Give another folder with --dir."
        return
    fi
    while :; do
        ask "Which folder should the server go in? It's made if it isn't there" "$default" "Type a folder, such as ~/minecraft, or press Enter for $BOLD$default$OFF"
        if take_folder "$ANSWER"; then break; fi
        say "$PROBLEM"
    done
}

download() {
    url="$DOWNLOADS/$BUILD"
    say "Downloading Calcite ${BUILD#v} ($ASSET)..."
    fetch "$url/SHA256SUMS" "$WORK/SHA256SUMS" || fail "could not download the checksums of ${BUILD#v}. Nightlies are kept for 30 days: $REPO/releases"
    fetch "$url/$ASSET" "$WORK/$ASSET" || fail "could not download $url/$ASSET."
    grep -E "^[0-9a-f]{64}  $ASSET\$" "$WORK/SHA256SUMS" > "$WORK/sum" || fail "$BUILD's checksums don't list $ASSET."
    (cd "$WORK" && sha256sum -c sum > /dev/null 2>&1) || fail "$ASSET doesn't match its checksum, so nothing was installed. Try again, and report it if it goes on."
    did "Checked its SHA-256"
    if fetch "$url/nightly.json" "$WORK/nightly.json" 2> /dev/null; then
        MINECRAFT=$(grep -oE '"minecraft": *"[0-9.]+"' "$WORK/nightly.json" | head -n 1 | sed 's/.*"\([0-9.]*\)"/\1/') || MINECRAFT=""
    fi
    # Each file is taken by name, and only as a plain file.
    mkdir "$WORK/new"
    for f in calcite libwasmtime.so LICENSE NOTICE README.txt THIRD_PARTY.txt; do
        tar -xzf "$WORK/$ASSET" -C "$WORK/new" --no-same-owner "calcite/$f" 2> /dev/null || true
        if [ -L "$WORK/new/calcite/$f" ] || { [ -e "$WORK/new/calcite/$f" ] && [ ! -f "$WORK/new/calcite/$f" ]; }; then fail "$f in $ASSET isn't a plain file."; fi
    done
    [ -f "$WORK/new/calcite/calcite" ] || fail "$ASSET has no server in it."
    chmod 0755 "$WORK/new/calcite/calcite"
}

# Runs the new program before anything is replaced: an old glibc, a CPU it isn't for or a folder
# mounted noexec shows here.
try_program() {
    code=0
    (cd / && own "$WORK/new/calcite/calcite" --help > "$WORK/try.log" 2>&1 < /dev/null) || code=$?
    if [ "$code" -ne 0 ]; then
        if grep -q 'GLIBC_' "$WORK/try.log"; then fail "this system's C library is too old for Calcite, which needs a newer Linux release. Docker works on older ones: $DOCS/docker"; fi
        if [ "$code" = 132 ]; then fail "this processor can't run this build. Try again with --cpu legacy."; fi
        if [ "$code" = 126 ]; then fail "this system doesn't let programs run from $WORK. Set TMPDIR to a folder that does, and run this again."; fi
        tail -n 5 "$WORK/try.log" >&2
        fail "the server doesn't run on this system (status $code). Systems without the usual library folders, such as NixOS, can use Docker: $DOCS/docker"
    fi
}

# A player's UUID by name from Mojang, as "UUID NAME", or nothing.
account() {
    fetch "$PROFILES/$1" "$WORK/account" 2> /dev/null || return 0
    id=$(tr -d ' \n' < "$WORK/account" | sed -n 's/.*"id":"\([0-9a-f]\{32\}\)".*/\1/p')
    exact=$(tr -d ' \n' < "$WORK/account" | sed -n 's/.*"name":"\([A-Za-z0-9_]\{1,16\}\)".*/\1/p')
    if [ -n "$id" ] && [ -n "$exact" ]; then
        printf '%s %s\n' "$(printf '%s' "$id" | sed 's/^\(.\{8\}\)\(.\{4\}\)\(.\{4\}\)\(.\{4\}\)/\1-\2-\3-\4-/')" "$exact"
    fi
}

ask_names() {
    while :; do
        ask "$1" "" "$2"
        names=$(printf '%s' "$ANSWER" | tr ',;' '  ')
        bad=""
        set -f
        for n in $names; do valid_player "$n" || bad=$n; done
        set +f
        if [ -z "$bad" ]; then return; fi
        say "\"$bad\" isn't a Minecraft name. Names have letters, digits and _, up to 16."
    done
}

questions() {
    title "Your server"
    say "Everything here can be changed later."
    ask "What should it be called in the server list?" "A Minecraft Server"
    put motd "$ANSWER"
    if [ -z "$OPS" ]; then
        ask_names "What's your Minecraft name? It makes you the admin" "Type it, or press Enter to skip"
        OPS=$names
    fi
    if [ -z "$ALLOWED" ]; then
        if yes_no "Let only people you list join? If not, anyone who can reach the server can" y; then
            put white-list true
            while :; do
                ask_names "Who else may join?" "Type their Minecraft names with commas between, or press Enter for nobody yet"
                ALLOWED=$names
                if [ -n "$ALLOWED$OPS" ]; then break; fi
                say "Nobody could join yet. You can add people later with: whitelist add NAME"
                if yes_no "Go on with an empty list?" n; then break; fi
            done
        else
            put white-list false
        fi
    fi
    case "$NL$CALCITE_SETS" in
        *"${NL}auto-update="*) ;;
        *)
            bugs=" Nightly builds can have bugs"
            case "$BUILD" in v*) bugs="" ;; esac
            if [ ! -e "$DIR/calcite.properties" ] && yes_no "Put new builds for the same Minecraft version in by themselves, while nobody is online?$bugs" n; then
                CALCITE_SETS="${CALCITE_SETS}auto-update=apply${NL}auto-update-when=empty$NL"
            fi
            ;;
    esac
    if yes_no "Change more settings (game mode, difficulty, world, players, port)?" n; then
        choose "Game mode" survival "survival creative adventure spectator"; put gamemode "$ANSWER"
        choose "Difficulty" easy "peaceful easy normal hard"; put difficulty "$ANSWER"
        number "Most players at once" 20 1 1000; put max-players "$ANSWER"
        choose "World type" normal "normal flat large_biomes amplified"; put level-type "minecraft:$ANSWER"
        ask "World seed" "" "Type one, or press Enter for a random one"; put level-seed "$ANSWER"
        number "View distance in chunks" 10 2 32; put view-distance "$ANSWER"
        ask_port
    elif [ "$FREE" != 25565 ]; then
        ask_port
    fi
}

# Whether something on this machine listens on TCP port $1, from the kernel's own tables, so it
# takes no other program.
taken() {
    cat /proc/net/tcp /proc/net/tcp6 2> /dev/null |
        awk -v port="$(printf ':%04X' "$1")" '$4 == "0A" && substr($2, length($2) - 4) == port { found = 1 } END { exit !found }'
}

# The first port from $1 on that nothing listens on.
free_port() {
    p=$1
    while [ "$p" -lt 65535 ] && taken "$p"; do p=$((p + 1)); done
    printf '%s' "$p"
}

ask_port() {
    if set_already server-port; then return; fi
    if [ "$FREE" != 25565 ]; then
        say ""
        say "Port 25565, Minecraft's usual one, is already in use on this machine, perhaps by another server."
    fi
    while :; do
        number "Which port should players join on?" "$FREE" 1 65535
        if ! taken "$ANSWER"; then break; fi
        say "Port $ANSWER is already in use too."
    done
    put server-port "$ANSWER"
}

# Writes the first settings and player lists, each only where there's no such file yet.
settings() {
    if [ -e "$DIR/server.properties" ]; then return; fi
    if $ASK; then questions; fi
    if ! set_already server-port && [ "$FREE" != 25565 ]; then
        put server-port "$FREE"
        did "Port 25565 is already in use on this machine, so this server gets $FREE"
    fi
    if [ -n "$ALLOWED" ]; then put white-list true; fi
    white="" admins=""
    for n in $OPS; do
        found=$(account "$n")
        if [ -z "$found" ]; then
            say "Couldn't look up $n. Once the server runs, use: op $n   and: whitelist add $n"
            continue
        fi
        entry="\"uuid\": \"${found% *}\", \"name\": \"${found#* }\""
        admins="$admins${admins:+,$NL}  { $entry, \"level\": 4, \"bypassesPlayerLimit\": false }"
        white="$white${white:+,$NL}  { $entry }"
    done
    for n in $ALLOWED; do
        case " $OPS " in *" $n "*) continue ;; esac
        found=$(account "$n")
        if [ -z "$found" ]; then
            say "Couldn't look up $n. Once the server runs, use: whitelist add $n"
            continue
        fi
        white="$white${white:+,$NL}  { \"uuid\": \"${found% *}\", \"name\": \"${found#* }\" }"
    done
    # The bar with the server's speed and players, at the bottom of the window it runs in.
    case "$NL$CALCITE_SETS" in *"${NL}console-dashboard="*) ;; *) CALCITE_SETS="${CALCITE_SETS}console-dashboard=bottom$NL" ;; esac
    printf '#Minecraft server properties\n#Calcite adds the other settings, at their defaults, on its first start\n%s' "$SETS" | own_file "$DIR/server.properties"
    if [ -n "$white" ] && [ ! -e "$DIR/whitelist.json" ]; then printf '[\n%s\n]\n' "$white" | own_file "$DIR/whitelist.json"; fi
    if [ -n "$admins" ] && [ ! -e "$DIR/ops.json" ]; then printf '[\n%s\n]\n' "$admins" | own_file "$DIR/ops.json"; fi
    if [ -n "$CALCITE_SETS" ] && [ ! -e "$DIR/calcite.properties" ]; then printf '%s' "$CALCITE_SETS" | own_file "$DIR/calcite.properties"; fi
    did "Wrote the settings to server.properties"
}

agreed_already() { grep -qiE '^[[:space:]]*eula[[:space:]]*[=:][[:space:]]*true[[:space:]]*$' "$DIR/eula.txt" 2> /dev/null; }

eula() {
    if agreed_already; then AGREED=true; return; fi
    if ! $AGREED && $ASK; then
        title "Minecraft's EULA"
        say "To run a Minecraft server you have to agree to Mojang's EULA: $EULA_LINK"
        if yes_no "Have you read it, and do you agree?" n; then AGREED=true; fi
    fi
    if $AGREED; then
        printf '#You agreed to the Minecraft EULA (%s) when you installed Calcite.\neula=true\n' "$EULA_LINK" | own_file "$DIR/eula.txt"
    fi
}

# The new program files are copied beside the old ones, then moved into place one by one. If that
# stops partway, cleanup puts the old ones back.
switch_program() {
    if $ROOT; then
        # Made by root and given away once: what's in it later belongs to the server's user already.
        if [ ! -d "$DIR" ]; then mkdir -p "$DIR" && chown calcite:calcite "$DIR"; fi
        own test -w "$DIR" || fail "the user calcite can't write in $DIR. Give it the folder with: chown -R calcite:calcite $DIR"
    else
        mkdir -p "$DIR" || fail "could not make $DIR."
    fi
    OLD=$(own mktemp -d "$DIR/.calcite-previous.XXXXXX") || fail "could not write in $DIR."
    STAGE=$(own mktemp -d "$DIR/.calcite-new.XXXXXX")
    own cp "$WORK/new/calcite/"* "$STAGE/" || fail "could not copy the server to $DIR. Is the disk full?"
    if ! $ROOT; then
        manage_script > "$STAGE/manage"
        chmod 0755 "$STAGE/manage"
    fi
    printf '%s\n' "$BUILD" | own_file "$STAGE/.calcite-build"
    SWITCHING=true
    for f in $PROGRAM; do
        if [ -e "$DIR/$f" ]; then own mv "$DIR/$f" "$OLD/$f"; fi
        if [ -e "$STAGE/$f" ]; then own mv "$STAGE/$f" "$DIR/$f"; fi
    done
    SWITCHING=false
    own rm -rf -- "$STAGE" "$OLD"
    OLD="" STAGE=""
    if $ROOT; then
        manage_script > "$WORK/manage"
        install -m 0755 "$WORK/manage" "$COMMAND"
    fi
    did "Installed Calcite ${BUILD#v} in $DIR"
}

# The command for the server: starting, stopping, the log, the console and uninstalling.
manage_script() {
    cat << EOF
#!/bin/sh
# Runs the Calcite server in $DIR. Its installer wrote this: $DOCS/start
DIR='$DIR'
NAME='$NAME'
COMMAND='$COMMAND'
PROGRAM='$PROGRAM'
DOCS='$DOCS'
EOF
    cat << 'EOF'
set -eu
usage() {
    cat << END
$COMMAND start             Start the server
$COMMAND stop              Save the world and stop the server
$COMMAND restart           Stop it and start it again
$COMMAND status            Say whether it's running
$COMMAND logs              Follow its log (Ctrl+C leaves; the server goes on)
$COMMAND console "op Steve"   Run a command in its console
$COMMAND console update    Install the newest build for this Minecraft version
$COMMAND uninstall         Remove the program and the service. Asks before it deletes a world

The guide: $DOCS/start
The server's commands: $DOCS/console
END
}
fail() { echo "$*" >&2; exit 1; }
SYSTEM=/etc/systemd/system
USER_UNITS=${XDG_CONFIG_HOME:-${HOME:-/nonexistent}/.config}/systemd/user
if [ -f "$SYSTEM/$NAME.service" ] && grep -qxF "WorkingDirectory=$DIR" "$SYSTEM/$NAME.service"; then
    UNITS=$SYSTEM
    FIFO=/run/$NAME.stdin
    ctl() { systemctl "$@"; }
elif [ -f "$USER_UNITS/$NAME.service" ] && grep -qxF "WorkingDirectory=$DIR" "$USER_UNITS/$NAME.service"; then
    UNITS=$USER_UNITS
    XDG_RUNTIME_DIR=${XDG_RUNTIME_DIR:-/run/user/$(id -u)}
    export XDG_RUNTIME_DIR
    FIFO=$XDG_RUNTIME_DIR/$NAME.stdin
    ctl() { systemctl --user "$@"; }
else
    UNITS=""
fi
if [ "$COMMAND" != "$DIR/manage" ] && [ "$(id -u)" -ne 0 ] && [ "${1:-}" != status ]; then fail "Use sudo: sudo $COMMAND $*"; fi
# Reads a file of the server's as the server's user, who could have made it a link to one that only
# root can read.
own() { if [ "$COMMAND" != "$DIR/manage" ]; then runuser -u calcite -- "$@"; else "$@"; fi; }
# Starts the service and waits until the server says it's ready, or ends.
begin() {
    log=$DIR/logs/latest.log
    mark=$(mktemp)
    sleep 1
    ctl reset-failed "$NAME.service" 2> /dev/null || true
    ctl start "$NAME.service"
    waited=0
    while [ "$waited" -lt 180 ]; do
        sleep 1
        waited=$((waited + 1))
        if [ -n "$(find "$log" -newer "$mark" 2> /dev/null)" ] && own grep -q 'Done (.*)! For help' "$log"; then
            rm -f -- "$mark"
            echo "The server is running."
            return
        fi
        if ! ctl is-active --quiet "$NAME.service"; then
            ctl stop "$NAME.service" 2> /dev/null || true
            rm -f -- "$mark"
            own tail -n 12 "$log" 2> /dev/null || true
            fail "The server didn't start. The lines above are the end of its log, $log"
        fi
    done
    rm -f -- "$mark"
    echo "It's still starting. Follow it with: $COMMAND logs"
}
case "${1:-}" in
    start)
        if [ -z "$UNITS" ]; then
            if [ "$COMMAND" != "$DIR/manage" ]; then fail "Its service is gone. Run the installer again to set it up."; fi
            cd "$DIR"
            exec ./calcite
        fi
        if ctl is-active --quiet "$NAME.service"; then echo "It's already running."; exit 0; fi
        begin
        ;;
    restart)
        [ -n "$UNITS" ] || fail "It isn't a service. Type stop in the window the server runs in, then start it again."
        ctl stop "$NAME.service"
        begin
        ;;
    stop)
        [ -n "$UNITS" ] || fail "It isn't a service. Type stop in the window the server runs in."
        ctl stop "$NAME.service"
        echo "Saved the world and stopped the server."
        ;;
    status)
        [ -n "$UNITS" ] || fail "It isn't a service, so it runs only where you started it."
        ctl status --no-pager "$NAME.service"
        ;;
    logs)
        own tail -n 50 -F "$DIR/logs/latest.log"
        ;;
    console)
        shift
        [ "$#" -gt 0 ] || fail "Give it a command, as in: $COMMAND console \"whitelist add Steve\""
        [ -n "$UNITS" ] || fail "It isn't a service. Type commands in the window the server runs in."
        # Writing to the pipe of a stopped server would start it.
        { ctl is-active --quiet "$NAME.service" && [ -p "$FIFO" ]; } || fail "The server isn't running. Start it with $COMMAND start"
        printf '%s\n' "$*" > "$FIFO"
        sleep 1
        own tail -n 5 "$DIR/logs/latest.log"
        ;;
    uninstall)
        if [ -z "$UNITS" ]; then
            for p in /proc/[0-9]*/exe; do
                if [ "$(readlink "$p" 2> /dev/null)" = "$DIR/calcite" ]; then fail "The server is running. Type stop in its window first."; fi
            done
        fi
        if [ -n "$UNITS" ]; then
            ctl disable --now "$NAME.service" "$NAME.socket" 2> /dev/null || true
            rm -f -- "$UNITS/$NAME.service" "$UNITS/$NAME.socket"
            ctl daemon-reload
        fi
        cd "$DIR"
        for f in $PROGRAM \
            calcite.prev calcite.new calcite.kept calcite.swapping calcite.update-undone \
            libwasmtime.so.prev libwasmtime.so.new libwasmtime.so.kept libwasmtime.so.prev-none; do rm -f -- "$DIR/$f"; done
        rm -f -- "$COMMAND"
        echo "Removed Calcite."
        answer=""
        if [ -t 0 ]; then
            echo
            echo "Your world, settings and plugins are still in $DIR:"
            ls -Aq | head -n 20 | sed 's/^/  /'
            echo
            echo "Delete all of that folder too? It can't be undone."
            printf '  Type delete, or press Enter to keep it: '
            IFS= read -r answer || answer=""
        fi
        if [ "$answer" = delete ]; then
            cd /
            rm -rf -- "$DIR" || fail "Couldn't delete all of $DIR."
            echo "Deleted $DIR."
        else
            echo "Kept your world, settings and plugins in $DIR."
        fi
        ;;
    *) usage ;;
esac
EOF
}

# Runs systemctl for the service's owner.
ctl() {
    if $ROOT; then systemctl "$@"; else systemctl --user "$@"; fi
}

has_systemd() {
    has systemctl && [ -d /run/systemd/system ] || return 1
    if $ROOT; then return 0; fi
    XDG_RUNTIME_DIR=${XDG_RUNTIME_DIR:-/run/user/$(id -u)}
    export XDG_RUNTIME_DIR
    systemctl --user show-environment > /dev/null 2>&1
}

unit_folder() {
    if $ROOT; then UNITS=/etc/systemd/system; else UNITS=${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user; fi
}

# A service of this name that runs another folder isn't ours to replace.
check_service() {
    unit_folder
    if [ -e "$UNITS/$NAME.service" ] && ! grep -qxF "WorkingDirectory=$DIR" "$UNITS/$NAME.service"; then
        fail "there's already a service named $NAME, for another folder. Give this one another name with --name."
    fi
}

service() {
    mkdir -p "$UNITS"
    if $ROOT; then
        fifo=/run/$NAME.stdin
        owner="User=calcite${NL}Group=calcite${NL}NoNewPrivileges=true${NL}PrivateTmp=true${NL}ProtectSystem=full"
        case "$DIR" in /home/*) ;; *) owner="$owner${NL}ProtectHome=true" ;; esac
        after="Wants=network-online.target${NL}After=network-online.target"
        target=multi-user.target
        socket_owner="${NL}SocketUser=calcite"
    else
        fifo="%t/$NAME.stdin"
        owner="" after="" target=default.target socket_owner=""
    fi
    # The console: what's written to this pipe is typed in the server's console.
    cat > "$UNITS/$NAME.socket" << EOF
[Unit]
Description=Console of the Calcite server in $DIR
PartOf=$NAME.service

[Socket]
ListenFIFO=$fifo
SocketMode=0600$socket_owner
RemoveOnStop=true
Service=$NAME.service
EOF
    # Calcite saves the world on SIGTERM and starts itself again after a crash. A server that ends
    # five times in five minutes can't run, and is left stopped.
    cat > "$UNITS/$NAME.service" << EOF
[Unit]
Description=Calcite Minecraft server in $DIR
StartLimitIntervalSec=300
StartLimitBurst=5
$after

[Service]
WorkingDirectory=$DIR
ExecStart=$DIR/calcite
Sockets=$NAME.socket
StandardInput=socket
StandardOutput=journal
StandardError=journal
Restart=on-failure
RestartSec=5
KillMode=mixed
TimeoutStopSec=120
$owner

[Install]
WantedBy=$target
EOF
    ctl daemon-reload
    ctl enable --quiet "$NAME.service"
    did "Set up the service $NAME, which starts with the machine"
    # A user's services stop when they log out unless lingering is on.
    if ! $ROOT && [ "$(loginctl show-user "$(id -un)" -p Linger --value 2> /dev/null)" != yes ]; then
        if ! loginctl --no-ask-password enable-linger 2> /dev/null; then
            LINGER="sudo loginctl enable-linger $(id -un)"
        fi
    fi
}

# Every line of server.properties is one of ours or the server's, so a plain read is enough.
port() {
    p=$(sed -n 's/^server-port=\([0-9]*\)$/\1/p' "$DIR/server.properties" 2> /dev/null | tail -n 1)
    printf '%s' "${p:-25565}"
}

# Starts the service and waits until the server says it's ready. If it isn't, says why.
start_service() {
    ctl stop "$NAME.service" 2> /dev/null || true
    ctl reset-failed "$NAME.service" 2> /dev/null || true
    port=$(port)
    if taken "$port"; then
        WHY="Port $port is already in use on this machine, perhaps by another server. Change server-port in $DIR/server.properties to $(free_port "$port"), which is free."
        return 1
    fi
    log=$DIR/logs/latest.log
    # The log of an earlier run is older than this.
    : > "$WORK/started"
    sleep 1
    printf 'Starting the server'
    if ! ctl start "$NAME.service"; then
        printf '\n'
        WHY="systemd couldn't start it. This says more: $SYSTEMCTL status $NAME"
        return 1
    fi
    waited=0
    while [ "$waited" -lt 180 ]; do
        sleep 1
        waited=$((waited + 1))
        printf '.'
        new=$(find "$log" -newer "$WORK/started" 2> /dev/null) || new=""
        if [ -n "$new" ] && own grep -q 'Done (.*)! For help' "$log"; then
            printf '\n'
            return 0
        fi
        if ! ctl is-active --quiet "$NAME.service"; then
            printf '\n'
            why_not "$new"
            # Not over and over, when it can't start.
            ctl stop "$NAME.service" 2> /dev/null || true
            return 1
        fi
    done
    printf '\n'
    WHY="It's still starting after three minutes. Follow it with: $SUDO$COMMAND logs"
    return 1
}

# Why the server ended while it was starting, from its log if it got as far as one ($1).
why_not() {
    WHY="It stopped while it was starting."
    if [ -n "$1" ]; then
        if own grep -qiE 'address already in use|something else is listening' "$log"; then
            WHY="Port $port is already in use on this machine. Change server-port in $DIR/server.properties."
        elif own grep -q 'FAILED TO BIND TO PORT' "$log"; then
            WHY="It couldn't use the address in $DIR/server.properties. Check server-ip there, which is empty on most servers, and server-port."
        elif own grep -q 'You need to agree to the EULA' "$log"; then
            WHY="Minecraft's EULA isn't agreed to: set eula=true in $DIR/eula.txt."
        fi
        say ""
        say "The end of its log:"
        own tail -n 12 "$log" | sed 's/^/  /'
    else
        WHY="$WHY This says more: $SYSTEMCTL status $NAME"
    fi
}

# Whether a firewall is on that may keep players out, and the command that lets them in.
firewall() {
    if grep -qs '^ENABLED=yes' /etc/ufw/ufw.conf; then
        say "sudo ufw allow $1/tcp"
    elif has firewall-cmd && has systemctl && systemctl is-active --quiet firewalld 2> /dev/null; then
        say "sudo firewall-cmd --permanent --add-port=$1/tcp && sudo firewall-cmd --reload"
    fi
}

# What the server is and how to join and run it, for the end of the install. $1 is running or
# ready (installed, and not started).
summary() {
    port=$(port)
    suffix=""
    if [ "$port" != 25565 ]; then suffix=":$port"; fi
    lan=""
    # A server-ip is an address someone picked, so there's none to guess.
    if ! grep -qs '^server-ip=.' "$DIR/server.properties"; then
        lan=$(ip -4 route get 192.0.2.1 2> /dev/null | sed -n 's/.* src \([0-9.]*\).*/\1/p' | head -n 1) || lan=""
        if [ -z "$lan" ]; then lan=$(hostname -I 2> /dev/null | awk '{ print $1 }') || lan=""; fi
    fi
    say ""
    if [ "$1" = running ]; then
        say "$GREEN$BOLD=== Your server is running ===$OFF"
    else
        say "$GREEN$BOLD=== Your server is installed ===$OFF"
    fi
    say "  Build      Calcite ${BUILD#v}${MINECRAFT:+, for Minecraft: Java Edition $MINECRAFT}"
    say "  Folder     $DIR"
    say "  Port       $port"
    title "Join it"
    say "In Minecraft, open Multiplayer, Add Server, and give it:"
    say "  On this machine          localhost$suffix"
    if [ -n "$lan" ]; then say "  On the same network      $lan$suffix"; fi
    say "  From anywhere else       $DOCS/friends says how"
    open=$(firewall "$port")
    if [ -n "$open" ]; then
        say "This machine's firewall is on. To let players in, run:"
        say "  $open"
    fi
    title "Run it"
    if [ "$SERVICE" = yes ]; then
        if [ "$1" != running ]; then say "  $SUDO$COMMAND start"; fi
        say "  $SUDO$COMMAND stop"
        say "  $SUDO$COMMAND status"
        say "  $SUDO$COMMAND logs"
        say "  $SUDO$COMMAND console \"say hello\""
        say "  $SUDO$COMMAND uninstall"
    else
        say "  $COMMAND start        Type stop in it to save and stop"
        say "  $COMMAND uninstall"
    fi
    title "Need help?"
    say "  The server's commands    $DOCS/console, or type help in its console"
    say "  The guide                $DOCS/start"
    say "  Ask people               https://calcitemc.com/discord"
    say ""
    if [ -n "${LINGER:-}" ]; then
        say "It stops when you log out. To keep it running, run this once:"
        say "  $LINGER"
    elif [ "$1" = running ]; then
        say "You can close this window. The server keeps running, and starts with the machine."
    fi
}

not_running() {
    say ""
    say "$RED$BOLD=== The server is installed, but it isn't running ===$OFF"
    say "Why:     $WHY"
    say "Folder:  $DIR"
    if [ "$SERVICE" = yes ]; then say "Then:    $SUDO$COMMAND start"; else say "Then:    $COMMAND start"; fi
    say "Help:    https://calcitemc.com/discord"
}

# Runs the server in this terminal, and says how it ended.
run_here() {
    port=$(port)
    if taken "$port"; then
        WHY="Port $port is already in use on this machine. Change server-port in $DIR/server.properties to $(free_port "$port"), which is free."
        not_running
        exit 1
    fi
    title "Starting it here"
    say "The server runs in this window. Type stop and press Enter to save the world and stop it."
    say ""
    cleanup
    WORK=""
    cd "$DIR"
    # Ctrl+C is for the server, which saves and stops on it.
    trap : INT
    code=0
    ./calcite < /dev/tty || code=$?
    say ""
    if [ "$code" -eq 0 ]; then
        say "The server has stopped. To start it again: $COMMAND start"
    else
        say "${RED}The server ended with an error (status $code).$OFF Its log is $DIR/logs/latest.log"
    fi
    exit "$code"
}

main() {
    parse "$@"
    CHANNEL=${CHANNEL:-$DEFAULT_CHANNEL}
    if $ASK && ! { : < /dev/tty; } 2> /dev/null; then
        fail "there's no terminal to ask questions on. Over ssh, add -t. Or use --yes with the options you want; --help lists them."
    fi
    if [ "$(id -u)" -eq 0 ]; then ROOT=true; fi
    need_glibc
    need_tools
    trap cleanup EXIT
    trap 'exit 130' INT
    trap 'exit 143' TERM HUP
    umask 022
    make_work

    say "${BOLD}Calcite${OFF}, a server for Minecraft: Java Edition"
    pick_archive
    pick_folder
    FREE=$(free_port 25565)
    given=$(printf '%s' "$SETS" | sed -n 's/^server-port=//p')
    if [ -n "$given" ] && [ ! -e "$DIR/server.properties" ]; then
        case "$given" in *[!0-9]* | 0* | ??????*) fail "\"$given\" isn't a port." ;; esac
        if [ "$given" -gt 65535 ]; then fail "\"$given\" isn't a port."; fi
        if taken "$given"; then fail "port $given is already in use on this machine. Port $(free_port "$given") is free."; fi
    fi
    need_libcurl
    if [ "$SERVICE" = ask ] || [ "$SERVICE" = yes ]; then
        if ! has_systemd; then
            if [ "$SERVICE" = yes ]; then fail "systemd can't run a service for this user here. Log in as the user itself rather than with su, or use --no-service."; fi
            SERVICE=no
        fi
    fi
    unit_folder
    if $ROOT; then SUDO="sudo " SYSTEMCTL="sudo systemctl"; else SUDO="" SYSTEMCTL="systemctl --user"; fi
    if [ "$SERVICE" = ask ]; then
        if [ -e "$UNITS/$NAME.service" ]; then SERVICE=yes; elif $UPDATE || ! $ASK; then SERVICE=no; fi
    fi
    if [ "$SERVICE" = yes ]; then check_service; fi
    pick_build
    download
    if $ROOT; then
        if ! id calcite > /dev/null 2>&1; then
            useradd --system --user-group --home-dir /nonexistent --no-create-home --shell "$(command -v nologin || echo /bin/false)" calcite || fail "could not make the user calcite."
            did "Made the user calcite, which the server runs as"
        fi
        chmod 0755 "$WORK" "$WORK/new" "$WORK/new/calcite"
    fi
    try_program

    switch_program
    settings
    eula
    if [ "$SERVICE" = ask ]; then
        SERVICE=no
        if yes_no "Keep the server running in the background, and start it with the machine?" y; then
            SERVICE=yes
            check_service
        fi
    fi
    if [ "$SERVICE" = yes ]; then service; fi
    if ! $AGREED; then
        if [ ! -e "$DIR/eula.txt" ]; then
            printf '#By changing the setting below to TRUE you are indicating your agreement to our EULA (%s).\neula=false\n' "$EULA_LINK" | own_file "$DIR/eula.txt"
        fi
        WHY="It won't start until you agree to Minecraft's EULA ($EULA_LINK). Set eula=true in $DIR/eula.txt, or run this installer again."
        not_running
        exit 0
    fi
    if [ "$SERVICE" = yes ] && $START; then
        if ! start_service; then
            not_running
            exit 1
        fi
        summary running
        return
    fi
    summary ready
    if $START && $ASK && ! $UPDATE; then
        if yes_no "Start the server now, in this window?" y; then run_here; fi
    fi
}

# Everything is in functions and called here, on the last line, so a download that stops partway
# runs nothing.
main "$@"
