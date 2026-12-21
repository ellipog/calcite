---
title: /version ends with a line for Calcite's build
kind: identity
cases:
  - session:*/*/<own version>
---

# /version ends with a line for Calcite's build

**Vanilla:** `VersionCommand` says a header and nine facts from `version.json`, the last whether the version is stable, each a system message.

**Calcite:** the same ten lines, then one of its own: `Calcite`, the release's tag with a link to its page on GitHub or that it's a development build, the commit if the build has one, and the platform ([D2516](../../docs/decisions.md)).

**Why:** the version a server owner reports a bug against is Calcite's, which vanilla's lines don't say.

The comparison takes out only a chat line that comes right after vanilla's last one and starts as Calcite's does. It stands on its own as `<own version>`, which this covers. Vanilla's ten lines are compared as any others, which `world-commands` does. On a Windows desktop the build time's zone differs there, as [D941](../../docs/decisions.md) says.
