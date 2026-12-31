# Heartbeat receiver

`heartbeat.calx` answers `https://calcitemc.com/api/heartbeat`. A `POST` with a server's random install ID records when it was last seen, and a `GET` returns the counts:

```json
{"active":72,"seen_24h":163,"window_minutes":90,"days":[{"day":"2026-12-26","most":75},{"day":"2026-12-27","most":72}]}
```

`days` has the most servers active at once on each of the last 90 days (UTC), which the homepage shows as a chart.

It keeps the IDs and times for 24 hours, and each day's highest count for good. [What a server sends](../../docs/guide/configuration.md#heartbeat) is in the configuration guide.

It runs as `calcite-heartbeat.service` on the server that serves calcitemc.com, on `127.0.0.1:4695`. The Store's `STORE_HEARTBEAT_UPSTREAM` names that address, and [`Caddy-heartbeat.template`](../store/Caddy-heartbeat.template) is its route.

## Install or update

Build it on the server, because a build from a newer Linux can need a newer glibc. As root, with this folder copied to `/root/heartbeat`:

```sh
/opt/calcite-store-calx/bin/calx build --release /root/heartbeat/heartbeat.calx -o /root/heartbeat/calcite-heartbeat
install -d -m 750 -o root -g calcite /srv/calcite/heartbeat
install -d -m 700 -o calcite -g calcite /srv/calcite/heartbeat/data
install -m 755 /root/heartbeat/calcite-heartbeat /srv/calcite/heartbeat/calcite-heartbeat
install -m 644 /root/heartbeat/calcite-heartbeat.service /etc/systemd/system/calcite-heartbeat.service
systemctl daemon-reload
systemctl enable calcite-heartbeat.service
systemctl restart calcite-heartbeat.service
curl -s http://127.0.0.1:4695/api/heartbeat
```

A server that reports during the restart isn't counted until its next report, an hour later.
