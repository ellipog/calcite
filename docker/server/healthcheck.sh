#!/bin/bash
# Healthy when the server's port takes a TCP connection on 127.0.0.1.
port=${SERVER_PORT:-}
if [ -z "$port" ] && [ -f /data/server.properties ]; then
    port=$(sed -n 's/^[ \t]*server-port[ \t]*=[ \t]*\([0-9]*\).*/\1/p' /data/server.properties | tail -n 1)
fi
case "$port" in
    '' | *[!0-9]*) port=25565 ;;
esac
exec 3<> "/dev/tcp/127.0.0.1/$port"
