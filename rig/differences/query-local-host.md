---
title: Query hostip reads an IPv4-mapped name service answer as IPv4 when server-ip is empty or 0.0.0.0
kind: platform
cases:
  - query:default-host-ip
---

# Query hostip reads an IPv4-mapped answer as IPv4

**Vanilla:** when `enable-query=true` and `server-ip` is empty or `0.0.0.0`, `QueryThreadGs4` takes `hostip` from `InetAddress.getLocalHost().getHostAddress()`. Java's native resolver keeps every IPv6 answer as an `Inet6Address`, an IPv4-mapped one (`::ffff:192.0.2.1`) too: it sorts after every IPv4 answer, and prints as `0:0:0:0:0:ffff:c000:201`. On macOS, where the name service has no answer for the machine's own name, Java takes the addresses of the interfaces that are up (`IFF_UP`) instead.

**Calcite:** resolves the machine's name as Java does (D2284): `localhost`, a name `gethostname` won't give, `localhost` in another case where the lookup fails, and on macOS the interfaces' addresses where it fails. It looks names up through `std.net.resolve`, which hands back a mapped answer as the IPv4 address inside it. So where the name service answers a mapped address, Calcite can pick it as the first IPv4 address, and print it as `192.0.2.1`. On macOS, `std.net.interfaces` counts an interface as up only while it's also running (`IFF_RUNNING`), so an interface that's up with no link isn't one of the addresses Calcite takes there.

**Why:** `std.net` has no way to keep the answer's family yet, or to see `IFF_UP` alone ([CLX-654](https://acta.aaenz.no/aaen-studios/clx#CLX-654)). Name services answer the machine's own name with a mapped address only where a hosts file or a resolver is set up to, and an interface that's up without a link rarely has an address. Every other case matches vanilla.

No rig probe tests `hostip` with an empty `server-ip`, so `query:default-host-ip` names the case one would have.
