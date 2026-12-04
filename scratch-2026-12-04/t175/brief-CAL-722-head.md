**Your card:** CAL-722 ("Throw as vanilla's file fixer does for a level.dat Player that isn't a compound") on the Acta board aaen-studios/calcite. Read it with get_task first: it gives vanilla's answer for `Player:5` and says what else to check. Move it to in_progress (assignee Elliot) and keep one progress comment on it.

The CAL-688 child found it: `storage/filefix.calx`'s `player_uuid` fails with `Unimplemented: a level.dat Player that isn't a compound, which vanilla's file fixer upgrades`, so the `filefix` probe answers `unimplemented`. Vanilla's `LevelDatToSavedDataFileFix.extractPlayerDataToFile` runs `DataFixTypes.PLAYER.update` on it, DataFixerUpper logs the failed read and hands back the tag as it was, and the write to the nil UUID's file then throws. That child checked its answers through the vanilla adapter (`oracle/vanilla-adapter`, built with `calx oracle/adapter.calx`), with the `filefix` probe's cases in `cases/filefix/` and vanilla's expected answers in `expected/26.3/filefix.json`. Read rig/README.md on probes and how vanilla's answers are recorded.

Then:
1. Record vanilla's answer for each kind of non-compound `Player` tag: a number, a string, a list, an empty list, a byte array and the other tag types. Note each one's log lines, what it throws and what it leaves on disk.
2. Make Calcite give the same lines and the same failure, leaving the world as vanilla leaves it. Comments say what vanilla does in plain words, name vanilla's method and cite the card. Match the surrounding code's style.
3. Add each as a `filefix` case, with its generated entry and vanilla's expected answer as the probe's tooling makes them, and add a unit test where one fits.

You get a worktree of your own: run `git fetch origin` there and branch from origin/main as `cal-722-level-dat-player-tag`.

Your rig tag range is 1440 to 1459. You likely need no session batch; the `filefix` probe and the unit tests are the evidence.

Read CLAUDE.md, src/README.md and rig/README.md first.

