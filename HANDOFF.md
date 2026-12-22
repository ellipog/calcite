# Handoff: custom generator API (CAL-2663)

Written 2026-12-22. Delete this file before the PR.

This branch has the plugin API additions a plugin needs to replace the whole world generator. There's no PR for it yet, on purpose. The last code commit is `938cbb8b9`, merged with main up to `aa345d4be`.

## Set up another PC

1. Install the newest Calx nightly (`calx update`). 202612211340 or newer works.
2. `git fetch origin && git switch cal-2663-add-the-full-custom-generator-api`
3. `calx oracle/fetch.calx` gets the vanilla server jar the tests need.
4. `calx build --release src/calcite.calx -o calcite` builds the server. It ran out of memory on a machine with 4 GB; `CALX_JOBS=2` lowers what it needs.

## Build a plugin against it

Start from `plugins/samples/worldgen_generator`, a whole Overworld generator with erosion. Its README has the install steps. In short:

- **From source (native):** needs `plugins/sdk` from this branch beside the plugin, and `compile-source-plugins=true` and `trusted-source-plugins=<plugin>` in `calcite.properties`. A prebuilt native library can't generate terrain.
- **WASM:** `calx build --target wasm32 --release X.calx -o X.wasm` (needs `wasm-ld`). It needs neither setting.
- Set `worldgen-budget-ms = 5000` for the plugin in `plugins/capabilities.toml`, or 20000 for the `extreme` preset as WASM.
- Use a new test world, and accept the EULA yourself in `eula.txt`.

Read `docs/plugins/worldgen.md` for how it works and `docs/plugins/api/` for the calls.

The branch has API 1.15 with functions 270 to 288. Those numbers will change once (see "Before the PR"), and every plugin built against the branch has to be rebuilt then.

## Good to know

- Within one stage call, sections are applied first, then block changes in order, then entities. A read later in the same call doesn't see them.
- Only the features stage may read or write the eight chunks around its own.
- Generation runs on several threads. It has to give the same result for the same seed and position every time.
- A plugin is turned off after 5 faults.
- A generator that owns features gets no vanilla structure pieces unless it asks for them.

Median processor time per chunk, on a busy i9-13900K. Vanilla's generator takes 5.4 ms.

| Sample's preset | Native | WASM |
| --- | --- | --- |
| `performance` | 10.4 ms | 7.9 ms |
| `balanced` | 12.3 ms | 11.4 ms |
| `realistic` | 13.8 ms | 15.4 ms |
| `extreme` | 20.3 ms | 23.4 ms |

## Tests

At `938cbb8b9`, on Linux:

- Debug: 10 of 10 generator and terrain tests.
- Release: 58 of 58 generator, terrain, chunk and plugin tests.
- Unit tests of the changed modules: all pass.
- Format, i18n, docs, plugin guide and generated API checks: pass.

Not run at `938cbb8b9`:

- A release build of the server.
- The comparison with vanilla's terrain. It was 3,643 of 3,643 at `e7cb135f8`, before the last merge of main.
- Windows. At `77cae79cd`, debug passed 7 of 8. `plugin_abi` failed only because the docs it reads weren't copied to the test machine. The release build ran out of memory there, so release has never been tested on Windows.
- A real server started with the generator and a player on it. The tests start the server inside the test process.

## Still open

- **To decide (CAL-2480):** a world now remembers its generator plugin, version, stages and settings in `data/calcite/generator.dat`. The server refuses to start if the plugin is missing or its version or stages differ, until the old setup is back or the file is deleted. That includes a plugin that's held back after a crash. If only the settings differ, the saved ones are used and it's logged. If that's right, it needs a row in `docs/decisions.md`.
- **Not in this branch:** stages a plugin defines itself (CAL-2488) and structure types a plugin defines itself (CAL-2490).
- **Follow-ups:** slow generation where many loaded chunks are far apart (CAL-2693), and a misleading message when WASM hits its instruction limit (CAL-2751).

## The scheduler fix goes first (#1492)

`8d10c0ce7` on this branch fixes a bug main has today: new chunks can stop generating for good where many loaded chunks are far apart (CAL-2692). It's also on its own in draft PR #1492, with a better time limit in its test. #1492 still needs its full test run, which its description lists. Its "Ran the relevant tests" box is unticked, so the PR standards check stays red until then.

Once it's merged, take main's version of `src/test/held_far_apart.calx` and its row in `tools/test_weights.txt` here.

## Before the PR

1. Merge main. It conflicts in the API schema, its six translations and the files generated from them.
2. Renumber in the same merge. The branch becomes **API 1.16 with functions 274 to 292**, unless something else has taken those numbers on main by then.
   - In `plugins/api/v1/calcite_v1.toml`, take main's version and put this branch's additions after it, with the new IDs, `since = "1.16"` and `minor = 16`. `git diff aa345d4be 938cbb8b9 -- plugins/api/v1` shows them. Main has 1.15 entries of its own by now, so don't replace every `1.15`.
   - Leave out the `[[reserved_function]]` entry (268 and 269). Both are on main now.
   - Do the same in `plugins/api/v1/reference/*.toml`.
   - Don't merge generated files by hand. Take main's and run `calx tools/gen_plugin_abi.calx`.
   - Set `api_version = "1.16"` in `plugins/samples/worldgen_generator/worldgen_generator.toml`.
3. Run `calx tools/gen_plugin_abi.calx --check`, `calx tools/check_plugin_guides.calx --status --examples`, `calx tools/check_i18n.calx --base origin/main`, `calx tools/check_docs.calx --base origin/main` and `calx fmt --check`.
4. Run the tests above again, with the ones that haven't run.
5. Delete this file.
