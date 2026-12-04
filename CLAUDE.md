# Working on Calcite

## Never wait idle

Don't sit and wait while something runs: a rig session, a test suite, a build, CI, or a background search. Start the next independent piece of work in the same turn, then check the result when its notification comes.

- Things to do meanwhile: read the vanilla source for the next fix, write the next change, update docs and Acta cards, look into the next card.
- Don't wait on CI after a push. Run `gh run list` once and carry on, then fix a red run later.
- Don't poll a running job over and over, and don't end a turn just to wait if there's other work to do.
- The only exception is a change that needs the running job's result. Even then, work on something that doesn't depend on it.
