#!/bin/sh
set -eu

repo=/opt/calcite-store
if [ "$(id -u)" != 0 ] || [ "$(uname -m)" != x86_64 ] || [ ! -f /opt/calcite-store/deploy/store/store.calx ]; then
    printf '%s\n' 'Run as root on Ubuntu 24.04 x86-64 with the checkout at /opt/calcite-store.' >&2
    exit 1
fi
. /etc/os-release
if [ "$ID" != ubuntu ] || [ "$VERSION_ID" != 24.04 ]; then
    printf '%s\n' 'Ubuntu 24.04 is required.' >&2
    exit 1
fi
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y age ca-certificates clang curl docker.io docker-compose-v2 gcc git libc6-dev lld openssl rclone ufw xz-utils
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
systemctl enable --now docker
. /opt/calcite-store/deploy/store/calx-release.env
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
if [ ! -f /var/lib/calcite-store/.env ]; then
    exec calx "$repo/deploy/store/store.calx" "$repo" /var/lib/calcite-store init
fi
exec calx "$repo/deploy/store/store.calx" "$repo" /var/lib/calcite-store provision
