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
if [ ! -x /opt/calcite-store-calx/bin/calx ]; then
    archive=$(mktemp /opt/calcite-store-calx.XXXXXXXX.tar.gz)
    curl -fsSL "$CALX_URL" -o "$archive"
    printf '%s  %s\n' "$CALX_SHA256" "$archive" | sha256sum -c
    install -d -m 0755 /opt/calcite-store-calx
    tar -xzf "$archive" -C /opt/calcite-store-calx --strip-components=1
    printf 'unlink %s\n' "$archive"
    unlink "$archive"
fi
export PATH=/opt/calcite-store-calx/bin:/usr/sbin:/usr/bin:/sbin:/bin
if [ ! -f "$state/.env" ]; then
    set -- init
else
    set -- provision
fi
if [ -n "$shared" ]; then
    set -- "$@" "$shared"
fi
exec calx "$repo/deploy/store/store.calx" "$repo" "$state" "$@"
