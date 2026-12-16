---
title: Expiring a renamed player's old name keeps their newer profile
kind: bug
cases:
  - usercache:renamed-profile-expiry
---

# Expiring a renamed player's old name keeps their newer profile

**Vanilla:** In `CachedUserNameToIdResolver.get(String)` (Vanilla 26.4), when a player has been cached under an old name and later added again under a new name with the same UUID, `profilesByName` holds both names while `profilesByUUID` points to the newer entry. Once the old name's 1-month expiry passes and a lookup hits the old name, vanilla unconditionally calls `this.profilesByUUID.remove(entry.getNameAndId().id())` and `this.profilesByName.remove(entry.getNameAndId().name().toLowerCase(Locale.ROOT))`. Because `profilesByUUID` now points at the newer entry for that UUID, removing by UUID evicts the player's current profile from `profilesByUUID` and drops it from `usercache.json` on save.

**Calcite:** `UserCache.cached` in `src/server/users.calx` only removes the entry's UUID from `by_id` when `self.by_id.get(id) == some(i)`, and only removes the name from `by_name` when `self.by_name.get(lower_name) == some(i)`. Expiring the old name still returns `none` and removes the stale name mapping, while keeping the same UUID's newer profile intact for UUID lookups and saves. [`src/test/users.calx`](../../src/test/users.calx) covers this.

**Why:** A stale lookup for a player's previous username should not evict their active, unexpired profile from `usercache.json`. Keeping the newer profile avoids losing valid UUID-to-name mappings after a player renames.

No rig probe tests renamed-profile expiry in `usercache.json`, so `usercache:renamed-profile-expiry` names the case one would have.
