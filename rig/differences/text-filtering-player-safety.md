---
title: Microsoft Player Safety text filter is not ported and HTTPS handshake shares connect timeout
kind: platform
cases:
  - text-filter:player-safety
  - text-filter:https-handshake-timeout
---

# Microsoft Player Safety text filter is not ported and HTTPS handshake shares connect timeout

**Vanilla:** `text-filtering-version=1` uses `PlayerSafetyServiceTextFilter` to authenticate with Azure via MSAL (`ConfidentialClientApplication`) using a Microsoft-issued tenant, application, and certificate. For HTTPS text-filter calls (`ServerTextFilter.getURLConnection`), Java's TLS handshake runs under the 2-second read timeout rather than the 15-second connect timeout.

**Calcite:** reads and validates `text-filtering-version=1` configuration and logs unreadable certificates the same way vanilla does, then runs with no filter instead of signing in to Azure ([D1900](../../docs/decisions.md), `CAL-1167`). For HTTPS text-filter connections, `std.http`'s 15-second connect timeout covers the TLS handshake too, so a peer that accepts TCP and stalls the TLS handshake times out after 15 seconds instead of 2 (tracked in `CLX-559`).

**Why:** only Microsoft's own deployments hold credentials accepted by the Player Safety Service, so vanilla itself fails sign-in and runs unfiltered on every third-party server. Separating the TLS handshake timeout from TCP connect awaits `CLX-559` in Calx's `std.http`.

No rig probe runs live Azure or stalled-TLS text-filter endpoints, so `text-filter:player-safety` and `text-filter:https-handshake-timeout` name the cases one would have.
