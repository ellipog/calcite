**Your card:** CAL-704 ("Run the experimental redstone wire evaluator where redstone_experiments is on") on the Acta board aaen-studios/calcite. Read it with get_task first. Move the card to in_progress (assignee Elliot) and keep one progress comment on it. The audit's row for it is row 1 of C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/audit2/blocks-n-z.md.

In a world with the `redstone_experiments` feature flag, vanilla 26.3 runs `ExperimentalRedstoneWireEvaluator` in place of `DefaultRedstoneWireEvaluator`, with `Orientation`, `ExperimentalRedstoneUtils.initialOrientation` and the neighbour updates that carry an orientation. Calcite runs the default redstone everywhere, so it never draws `Orientation.random(level.getRandom())`, and the level random drifts from vanilla's. Read the code that decides between the two (`RedStoneWireBlock`, `RedstoneWireEvaluator`, `Level.updateNeighborsAt` with an `Orientation`, `CollectingNeighborUpdater`), and every block whose behaviour changes with the flag. Look for the call sites passing `ExperimentalRedstoneUtils.initialOrientation` (pistons, observers, repeaters, comparators, buttons, levers, doors, rails and others), and match each one.

Then:
1. Make Calcite do what vanilla does where the flag is on, and keep the default path as it is where it's off. Comments say what vanilla does in plain words, name vanilla's method and cite the card. Match the surrounding code's style.
2. Add unit tests in src/test/ that show it (the existing tests show the style).
3. Add a rig session for a world with `redstone_experiments` on, if none exists, running wire, a piston, an observer, a repeater and a comparator, and register it as rig/README.md says. Run it, and the existing redstone sessions, through the batch script below. They must match vanilla.

If part of it needs something Calx lacks, finish the rest and report it. If it turns out much larger than one card, finish a coherent part (the wire evaluator and the orientation draws first) and report what's left.

You get a worktree of your own: run `git fetch origin` there and branch from origin/main as `cal-704-experimental-redstone`.

Your rig tag range is 1420 to 1439.

Read CLAUDE.md, src/README.md and rig/README.md first.

