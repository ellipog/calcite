---
title: Pack overlays reject ".." as a directory name
kind: exploit
cases:
  - pack:overlay-parent-dir
---

# Pack overlays reject ".." as a directory name

**Vanilla:** `OverlayMetadataSection.validateOverlayDir` checks each overlay entry's `directory` against the pattern `[-_a-zA-Z0-9.]+`, which matches `".."`. When loading a folder data pack, `PathPackResources.PathResourcesSupplier.openResources` resolves each overlay with `content.resolve(overlayName)`, so an overlay named `".."` resolves to the pack's parent directory and exposes files outside the pack (such as a parent `data/` folder).

**Calcite:** `valid_overlay` in `src/pack/meta.calx` rejects `".."` alongside empty names and invalid characters, failing the pack's metadata with `.. is not accepted directory name` (the same error format vanilla uses for other rejected overlay directory names). Both snapshot/zip packs and live folder packs refuse to read outside the pack directory. [`src/test/pack_meta.calx`](../../src/test/pack_meta.calx) and [`src/test/pack_repository.calx`](../../src/test/pack_repository.calx) cover this.

**Why:** allowing a folder data pack to traverse to its parent directory via `".."` lets an untrusted pack read files outside its own directory. No legitimate pack names an overlay `".."`, so rejecting it closes the path traversal without breaking real packs.

No rig probe tests folder pack overlay traversal, so `pack:overlay-parent-dir` names the case one would have.
