#!/bin/sh
set -eu

repo=/opt/calcite-store
state=/var/lib/calcite-store
shared=
if [ "${1:-}" = --shared-host ] && [ "$#" = 1 ]; then
    repo=/srv/calcite/store-src
    state=/srv/calcite/store-state
    shared=shared
elif [ "$#" != 0 ]; then
    printf '%s\n' 'Usage: bootstrap.sh [--shared-host]' >&2
    exit 1
fi
if [ "$(id -u)" != 0 ] || [ "$(uname -m)" != x86_64 ] || [ ! -f "$repo/deploy/store/store.calx" ]; then
    printf 'Run as root on Ubuntu 24.04 x86-64 with the checkout at %s.\n' "$repo" >&2
    exit 1
fi
. /etc/os-release
if [ "$ID" != ubuntu ] || [ "$VERSION_ID" != 24.04 ]; then
    printf '%s\n' 'Ubuntu 24.04 is required.' >&2
    exit 1
fi
if [ -n "$shared" ]; then
    for tool in age clang curl docker gcc git lld openssl rclone xz; do
        if ! command -v "$tool" >/dev/null; then
            printf 'Install %s before shared-host provisioning.\n' "$tool" >&2
            exit 1
        fi
    done
    docker compose version
    if [ "$(docker info --format '{{.CgroupDriver}}')" != systemd ] || ! systemctl is-active --quiet calcite.slice; then
        printf '%s\n' 'Shared-host mode requires Docker using the systemd cgroup driver and an active calcite.slice.' >&2
        exit 1
    fi
else
    apt-get update
    DEBIAN_FRONTEND=noninteractive apt-get install -y age ca-certificates clang curl docker.io docker-compose-v2 gcc git libc6-dev lld openssl rclone ufw xz-utils
    ufw allow OpenSSH
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw --force enable
    systemctl enable --now docker
fi
. "$repo/deploy/store/calx-release.env"
# A new pin replaces the installed Calx only once it's downloaded, checked, unpacked and run, so
# until then the old one stays and works. Nothing records which Calx an older bootstrap installed,
# so that one is replaced too.
calx_home=/opt/calcite-store-calx
if [ ! -x "$calx_home/bin/calx" ] || [ "$(cat "$calx_home/release.sha256" 2>/dev/null)" != "$CALX_SHA256" ]; then
    fresh=$(mktemp -d "$calx_home.XXXXXXXX")
    trap 'rm -rf -- "$fresh"' EXIT
    trap 'exit 1' HUP INT TERM
    curl -fsSL "$CALX_URL" -o "$fresh/calx.tar.gz"
    printf '%s  %s\n' "$CALX_SHA256" "$fresh/calx.tar.gz" | sha256sum -c
    install -d -m 0755 "$fresh/new"
    tar -xzf "$fresh/calx.tar.gz" -C "$fresh/new" --strip-components=1
    "$fresh/new/bin/calx" --version
    printf '%s\n' "$CALX_SHA256" > "$fresh/new/release.sha256"
    # Nothing stops it between the two moves.
    trap '' HUP INT TERM
    if [ -e "$calx_home" ]; then
        mv -T "$calx_home" "$fresh/old"
    fi
    if ! mv -T "$fresh/new" "$calx_home"; then
        if [ -e "$fresh/old" ]; then
            mv -T "$fresh/old" "$calx_home"
        fi
        exit 1
    fi
    rm -rf -- "$fresh"
    trap - EXIT HUP INT TERM
fi
export PATH="$calx_home/bin:/usr/sbin:/usr/bin:/sbin:/bin"
if [ ! -f "$state/.env" ]; then
    set -- init
else
    set -- provision
fi
if [ -n "$shared" ]; then
    set -- "$@" "$shared"
fi
exec calx "$repo/deploy/store/store.calx" "$repo" "$state" "$@"
