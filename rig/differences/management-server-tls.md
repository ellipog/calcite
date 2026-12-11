---
title: Management server TLS supports TLS 1.3 and a subset of PKCS #12 key types
kind: platform
cases:
  - management:tls-keystore
---

# Management server TLS supports TLS 1.3 and a subset of PKCS #12 key types

**Vanilla:** `management-server-tls-enabled=true` (the default) wraps the JSON-RPC management server with Netty's `SslHandler` loaded from the PKCS #12 keystore configured by `management-server-tls-keystore` and its password (`MINECRAFT_MANAGEMENT_TLS_KEYSTORE_PASSWORD`, `-Dmanagement.tls.keystore.password`, or `management-server-tls-keystore-password`). Netty negotiates TLS 1.2 or TLS 1.3, serves any key type the JVM's JSSE provider supports (including P-384, P-521, and RSA keys larger than 4096 bits), and starts even with a certificate-only keystore (failing only on incoming handshakes).

**Calcite:** serves management server TLS over `std.net.listen_tls` (`CLX-374`) loaded with `std.crypto.pkcs12` (`CLX-501`) using the same PKCS #12 path and three-tier password precedence, with three remaining platform differences:

- **TLS 1.3 only:** `std.net.listen_tls` negotiates TLS 1.3 and rejects TLS 1.2-only clients with a `protocol_version` alert (70).
- **Supported key types:** `std.net.Certificate` accepts P-256, RSA 2048-4096, and Ed25519 private keys. Keystores with other curves (such as JDK 19+ `keytool -genkeypair -keyalg EC`, which defaults to P-384) or RSA keys larger than 4096 bits fail startup with `not a supported TLS key`.
- **Certificate-only keystores fail fast:** a PKCS #12 file with certificates and no private key fails at startup with vanilla's setup instructions instead of starting a listener whose handshakes all fail.

**Why:** Calx's TLS server runtime (`CLX-374`) is intentionally TLS 1.3-only with P-256, RSA 2048-4096, and Ed25519 keys, and `std.net.listen_tls` requires a usable private key before binding the socket.

No rig probe tests management-server TLS keystores, so `management:tls-keystore` names the case one would have.
