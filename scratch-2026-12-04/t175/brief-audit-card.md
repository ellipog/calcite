**Your card:** CARD ("TITLE") on the Acta board aaen-studios/calcite. Read it with get_task first. Each subtask is a gap CAL-520's second audit found. The full table, with vanilla's and Calcite's lines for each gap, is in C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/TABLE. Move the card to in_progress (assignee Elliot), tick each subtask as you close it, and keep one progress comment on it.

For each gap:
1. Check it's still missing on origin/main. Other cards may have closed it.
2. Make Calcite do what vanilla does. Comments say what vanilla does in plain words, name vanilla's method and cite the card. Match the surrounding code's style.
3. Add or extend a unit test in src/test/ that shows it (the existing tests show the style).
4. Run the rig sessions that reach it, through the batch script below. Look for existing sessions in rig/README.md and rig/runner/session_configs.calx.

If a gap needs something Calx lacks, or has no meaning outside the JVM, leave it and say why. If one turns out large, finish the rest first and report it.

You get a worktree of your own: run `git fetch origin` there and branch from origin/main as `BRANCH`.

Your rig tag range is RANGE.

Read CLAUDE.md, src/README.md and rig/README.md first.

