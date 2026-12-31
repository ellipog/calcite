---
title: The server tells calcitemc.com once an hour that it's running
kind: feature
cases:
  - server:heartbeat
---

# The server tells calcitemc.com once an hour that it's running

**Vanilla:** the dedicated server has nothing like it.

**Calcite:** with `heartbeat=true` in `calcite.properties`, the default, `Heartbeat` in [`src/server/heartbeat.calx`](../../src/server/heartbeat.calx) sends one HTTPS POST to `https://calcitemc.com/api/heartbeat` 3 minutes after the start and then once an hour. The body is `{"id":"<uuid>"}` and nothing else, and the `User-Agent` is `calcite`. The UUID is random, made for the first one and kept in `cache/heartbeat-id`. A line in the log at the start says that it's on, where it goes and how to turn it off.

It's sent from a thread of its own, through a short-lived process, and gives up after 5 seconds. It never holds up a tick, and nothing is logged when it fails. It's off with `heartbeat=false`, where the environment variable `CI` or `GITHUB_ACTIONS` is set, in a replay and in the rig's own sessions. [`src/test/heartbeat.calx`](../../src/test/heartbeat.calx) covers what's sent and that the UUID is kept.

**Why:** it counts the servers that run Calcite without collecting anything about them (D2545 in [`docs/decisions.md`](../../docs/decisions.md)). [The guide](../../docs/guide/configuration.md#heartbeat) says what the site keeps. Players can't notice it.

The rig turns it off, so `server:heartbeat` names the case one of its sessions would have.
