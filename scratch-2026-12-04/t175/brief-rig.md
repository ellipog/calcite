**Running the rig.** The rig plays the same scripted session against vanilla and against Calcite and compares the packets, the level random draws ("tapes") and the saves. Run it only through the batch script, which shares the PC's rig slots with other work and caches vanilla's side:

    RIG_SLOTS=6 bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/batch.sh TAG <your checkout> <commit> SESSION...

For flags, such as `--keep`, which keeps the session folders after a run, use `batchf.sh TAG <checkout> <commit> "FLAGS" SESSION...` from the same folder.

- **TAG** is a number from the range you were given, a new one each run.
- **Commit everything first.** The batch checks out `<commit>` in your checkout, so uncommitted work is lost.
- **Results:**
  - one line per session in `.../t175/done<TAG>.txt`;
  - each session's full report in `.../t175/sess<TAG>-<session>.txt`;
  - the session folders, with --keep, in `<your checkout>/build/rig/sessions/<session>/{vanilla,calcite}/`: the packets (`<session>.jsonl`), the tape (`tape.txt`), the tickets (`tickets.txt`), entities, goals and logs.
- **While a batch runs in your checkout, don't edit files there.** It builds from the checkout.
- A batch takes 5–30 minutes. Do other work, such as reading code, while it runs, and don't poll it in a tight loop.
- Session names are configs in rig/runner/sessions.calx (`--config NAME`).
- Vanilla's side of `fuzz-*` sessions and a few others varies from run to run (`VARIES` in rig/runner/vanilla_cache.calx). Run those twice before trusting a difference.
