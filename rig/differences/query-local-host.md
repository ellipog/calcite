---
title: Query hostip reads an IPv4-mapped name service answer as IPv4 when server-ip is empty
kind: platform
cases:
  - query:default-host-ip
---

# Query hostip reads an IPv4-mapped answer as IPv4

**Vanilla:** when `enable-query=true` and `server-ip` is empty, `QueryThreadGs4` takes `hostip` from `InetAddress.getLocalHost().getHostAddress()`. Java's native resolver keeps every IPv6 answer as an `Inet6Address`, an IPv4-mapped one (`::ffff:192.0.2.1`) too: it sorts after every IPv4 answer, and prints as `0:0:0:0:0:ffff:c000:201`.

**Calcite:** resolves the machine's name as Java does (D2282), through `std.net.resolve`, which hands back a mapped answer as the IPv4 address inside it. So where the name service answers a mapped address, Calcite can pick it as the first IPv4 address, and print it as `192.0.2.1`.

**Why:** `std.net` has no way to keep the answer's family yet ([CLX-654](https://acta.aaenz.no/aaen-studios/clx#CLX-654)). Name services answer the machine's own name with a mapped address only where a hosts file or a resolver is set up to. Every other answer, and `localhost`, match vanilla.

No rig probe tests `hostip` with an empty `server-ip`, so `query:default-host-ip` names the case one would have.
