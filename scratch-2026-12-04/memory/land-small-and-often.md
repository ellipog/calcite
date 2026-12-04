---
name: land-small-and-often
description: "Calcite landings go to main in small pieces every hour or two, not as one big held-back stack"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 1cd5f23a-daac-46e8-a5ad-d597817a56fa
  modified: 2026-11-29T15:05:28.620Z
---

Land each fix, or a small group of related fixes, on main as soon as it passes `calx check`, its tests and its own session re-run. Aim for something on main every hour or two of work, as long as CI stays green. Keep the D numbers and decision rows (docs/decisions.md) as before, just in smaller pieces. Don't hold verified work back waiting on an unrelated batch or investigation; land it and fix any later finding in a follow-up commit, or file it as its own card.

**Why:** Elliot (relayed by his assistant, 2026-11-29) said too much unpushed work was being held: nothing had reached main for ten hours while a ~100-commit WIP stack waited on more session batches.

**How to apply:** after each fix is verified, cut a D-numbered commit straight onto origin/main; in progress updates, say what landed (D numbers) and what's still held back and why. See [[calcite-landing-flow]].
