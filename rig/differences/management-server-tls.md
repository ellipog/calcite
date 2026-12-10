---
title: Management server TLS is not enabled yet
kind: platform
cases:
  - management:tls-keystore
---

# Management server TLS is not enabled yet

**Vanilla:** `management-server-tls-enabled=true` (the default) wraps the JSON-RPC management server with Netty's `SslHandler` loaded from the PKCS #12 keystore configured by `management-server-tls-keystore` and `management-server-tls-keystore-password`.

**Calcite:** fails startup when `management-server-tls-enabled=true` and the keystore is missing, just as vanilla does, and also refuses startup with an existing keystore because Calx does not yet have a TLS server (`CLX-374`) or a PKCS #12 reader (`CLX-501`).

**Why:** server-side TLS and PKCS #12 loading depend on Calx standard-library support tracked in `CLX-374` and `CLX-501`.

No rig probe tests management-server TLS keystores, so `management:tls-keystore` names the case one would have.
