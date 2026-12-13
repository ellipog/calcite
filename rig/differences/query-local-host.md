---
title: Query hostip differs for an IPv4-mapped answer, a machine name outside ASCII, and macOS interfaces without a link, when server-ip is empty or 0.0.0.0
kind: platform
cases:
  - query:default-host-ip
---

# Query hostip in three rare machine setups

**Vanilla:** when `enable-query=true` and `server-ip` is empty or `0.0.0.0`, `QueryThreadGs4` takes `hostip` from `InetAddress.getLocalHost().getHostAddress()`. Java decodes the machine's name with the platform charset and hands it to `getaddrinfo` as it is. Its native resolver keeps every IPv6 answer as an `Inet6Address`, an IPv4-mapped one (`::ffff:192.0.2.1`) too: that sorts after every IPv4 answer, and prints as `0:0:0:0:0:ffff:c000:201`. On macOS, where the name service has no answer for the machine's own name, Java takes the addresses of the interfaces that are up (`IFF_UP`) instead.

**Calcite:** resolves the machine's name as Java does (D2284). That covers `localhost`, a name `gethostname` won't give, `localhost` in another case where the lookup fails, and on macOS the interfaces' addresses where it fails. It differs in three places:

- **A mapped answer.** `std.net.resolve` hands back a mapped answer as the IPv4 address inside it. So where the name service answers a mapped address, Calcite can pick it as the first IPv4 address, and print it as `192.0.2.1`.
- **A name outside ASCII.** `std.net.resolve` fails a name with any character other than ASCII letters, digits, `.`, `-`, `_`, `:` and `%`, or one of 256 bytes or more, without asking the name service. `std.net.host_name` gives `""` for a name that isn't UTF-8. So a machine named `localhoſt` that the hosts file knows gets Calcite's fallback (the loopback, as for `localhost` in another case), where Java gets the hosts file's answer. On macOS it gets the interfaces' addresses, and elsewhere a name like `my host` gets the warning and `0.0.0.0`.
- **An interface without a link.** On macOS, `std.net.interfaces` counts an interface as up only while it's also running (`IFF_RUNNING`), so an interface that's up with no link isn't one of the addresses Calcite takes there.

**Why:** `std.net` can't keep the answer's family yet, or see `IFF_UP` alone ([CLX-654](https://acta.aaenz.no/aaen-studios/clx#CLX-654)), and its resolver checks a name's characters before it asks the system ([CLX-656](https://acta.aaenz.no/aaen-studios/clx#CLX-656)). Each needs a machine set up for it:
- A name service answers the machine's own name with a mapped address only where a hosts file or a resolver is set up to.
- Machine names are ASCII host names nearly everywhere. `hostnamectl`, for one, keeps any other name only as the pretty name and sets an ASCII host name from it.
- An interface that's up without a link rarely has an address.

No rig probe tests `hostip` with an empty `server-ip`, so `query:default-host-ip` names the case one would have.
