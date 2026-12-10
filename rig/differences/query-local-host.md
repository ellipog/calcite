---
title: Query hostip uses the first non-loopback IPv4 interface when server-ip is empty
kind: platform
cases:
  - query:default-host-ip
---

# Query hostip uses the first non-loopback IPv4 interface when server-ip is empty

**Vanilla:** when `enable-query=true` and `server-ip` is empty, `QueryThreadGs4` populates `hostip` from `InetAddress.getLocalHost().getHostAddress()`, which resolves the machine's hostname through the OS name service.

**Calcite:** picks the first up, non-loopback IPv4 interface address from `std.net.interfaces()`, because `std.net` does not currently provide local hostname resolution. On a multi-homed host where the hostname resolves to a different interface, `hostip` can differ.

**Why:** this is a platform/stdlib limitation until `std.net` exposes hostname lookup; explicit `server-ip` values match vanilla directly.

No rig probe tests multi-interface default `hostip` resolution, so `query:default-host-ip` names the case one would have.
