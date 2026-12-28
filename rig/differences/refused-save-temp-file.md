---
title: A player's save that's refused leaves no temporary file
kind: feature
cases:
  - world_folder:player-save-over-folder
  - world_folder:player-save-over-full-folder
  - world_folder:player-save-old-is-a-full-folder
  - world_folder:player-save-both-folders
---

# A player's save that's refused leaves no temporary file

**Vanilla:** `PlayerDataStorage.save` writes a player's data to a new file, `<uuid>-<number>.dat`, then puts it in the place of `<uuid>.dat` with `Util.safeReplaceFile`. Where that gives up, as with a folder where `<uuid>.dat_old` goes, the new file stays in `players/data`. Nothing reads it, and the save isn't tried again.

**Calcite:** The same steps are tried as often, with the same log lines, and every other file is left the same. Then the new file is removed (`save_bytes_checked` in [`src/storage/players.calx`](../../src/storage/players.calx)).

**Why:** Calcite keeps the data and tries the save again, each time through a new file. Left there, they would fill the disk for as long as the save is refused.
