---
title: JVM-only server.properties flags are ignored
kind: platform
cases:
  - properties:jvm-only
---

# JVM-only server.properties flags are ignored

**Vanilla:** `use-native-transport` selects Netty's Linux Epoll transport instead of NIO, and `enable-jmx-monitoring` registers the `MinecraftServerStatistics` MBean for JMX tick-time polling.

**Calcite:** parses and preserves both keys in `server.properties`, but neither flag changes runtime behavior. Calcite uses its native OS networking directly and has no JVM or JMX MBean server.

**Why:** both flags exist to configure Java libraries (Netty and JMX) that do not exist outside a JVM.

No rig probe tests JMX MBeans or Netty transport internals, so `properties:jvm-only` names the case one would have.
