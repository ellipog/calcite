---
title: The full query lists the server's plugins
kind: feature
cases:
  - query:plugins
---

# The full query lists the server's plugins

**Vanilla:** `QueryThreadGs4` (Vanilla 26.4) writes `DedicatedServer.getPluginNames()` as the full status's `plugins`, and that's always empty.

**Calcite:** with `query-plugins=true` in `calcite.properties`, the default, `plugins` lists the plugins that are enabled as Bukkit's servers do: `Calcite <build>: <id> <version>; <id> <version>`. A server without an enabled plugin answers with an empty one, as vanilla does, and so does one with `query-plugins=false`. The query itself is off by default, as in vanilla (`enable-query`). See D2317 in [`docs/decisions.md`](../../docs/decisions.md). [`src/test/rcon.calx`](../../src/test/rcon.calx) and [`src/test/plugin_ops_gate.calx`](../../src/test/plugin_ops_gate.calx) cover it on and off.

**Why:** server lists and monitoring tools read that field to show a server's plugins.

No rig probe asks a server with plugins for its full status, so `query:plugins` names the case one would have.
