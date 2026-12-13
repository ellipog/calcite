#!/bin/bash
# Healthy when the server's port takes a TCP connection on 127.0.0.1. The port is the one in
# server.properties, which the entrypoint has written by the time the server starts, whatever
# set it; 25565 before there's a file.
port=
if [ -f /data/server.properties ]; then
    port=$(sed -n 's/^[ \t]*server-port[ \t]*[=:][ \t]*\([0-9]*\)[ \t]*$/\1/p' /data/server.properties | tail -n 1)
fi
case "$port" in
    '' | *[!0-9]*) port=25565 ;;
esac
exec 3<> "/dev/tcp/127.0.0.1/$port"
