# Calcite's website

The public site, and the brand guide and component sheet behind it. It's a Next.js app, built with bun, that reads the rest of the repo as it builds: the guide's Markdown, the plan, the benchmark results, the rig's cases and the sample plugins. Change those and the site follows on its next build. There's nothing to keep in sync by hand.

## Running it

```sh
cd site
bun install
bun run data
bun run dev
```

The site is then at http://localhost:3000. Under `next dev` it also serves two internal pages, which a production build leaves out:

- `/brand-guide`, the brand guide: the mark, colors, type, the Bayer patterns, motion and the charts;
- `/components`, every component the site is built from, in each of its states.

| Command | What it does |
|---|---|
| `bun run dev` | The site and the internal pages, reloading as files change |
| `bun run build` | Regenerates `src/lib/data.ts`, then builds the public site, including the Store, Forums, Studio and Admin |
| `bun run build:internal` | The same, with the internal pages in it |
| `bun run start` | Serves the last build |
| `bun run typecheck` | TypeScript, without building |
| `bun run lint` | ESLint |
| `bun run data` | Regenerates `src/lib/data.ts` only |
| `bun run tiles` | Redraws the Bayer tiles in `src/styles/tiles.css` and the icons in `src/app/` |
| `bun run banner` | Redraws the repo README's banner, `assets/logo/calcite-banner.png` and `calcite-banner-dark.png` |
| `bun run readme` | Redraws the repo README's world generation chart in `assets/readme/`, and rewrites the table under it in `README.md` and its translations, from `bench/results` |
| `bun run chart` | Renders Calcite-styled PNG charts (12 panel types, multi-panel/custom grids, CSV & CLI modes) for PRs and benchmarks |
| `bun run post` | Renders a 1600 × 900 social post PNG and 30 fps MP4 from a JSON spec in `scripts/posts/` into `build/posts/` |

## Where each page comes from

| Page | Source |
|---|---|
| `/` | `src/app/[locale]/page.tsx`, with numbers from `src/lib/data.ts`, the hot restart and crash measurements and the comparison with vanilla from `docs/hosting.md`'s tables, the compatibility search over the guide, the differences in `rig/differences/` and the protocol bot's scenarios in `src/rig/session.calx` (`compatibilityIndex()` in `src/lib/repo.ts`), the count of cases for each step of world generation from `cases/<probe>/*.json`, and the `/sethome` handler in `src/components/site/plugin-preview.tsx`, copied from `src/test/plugin_sdk.calx` |
| `/benchmarks` | `src/lib/data.ts` and the SteelMC runs read by `src/lib/steelmc.ts` |
| `/minecraft-server-software` | `src/lib/i18n/compare.ts` and its translations, with the speeds from `src/lib/data.ts`. What it says about the other servers is looked up by hand, on the day in `CHECKED` |
| `/brand` | `src/lib/i18n/brand.ts`, with the files of the logo drawn by `src/lib/brand/logo.ts` and served from `/brand-files/` |
| `/github` | `src/lib/i18n/github.ts`, with numbers counted in `src/lib/github.ts` from the pull requests and CI runs that `.github/workflows/github-stats.yml` lists once a day (`tools/github_stats.calx`) in `charts/other/github-stats/events.json` on the `media` branch. A webhook on the repo sends each new one to `/api/github`, `/api/github/changes` tells the open pages, and `/api/github/pulls` lists a model's pull requests for the models' chart (`src/lib/github-live.ts`). The key in the webhook's address has its SHA-256 there as `KEY_HASH`, so a new key needs a new hash |
| `/docs` and `/docs/*` | `docs/guide/README.md` and the pages it lists, then `plugins/api/HOST_API.md` and the plugin guide pages it lists, then the plugin ABI reference in `docs/plugins/api/`, in the order its `README.md` lists them |
| `/docs/plugins` | The plugins overview, in the docs frame: sections of `plugins/api/HOST_API.md` and `plugins/samples/README.md`, and the samples' code |
| `/profile` and `/profile/*` | The profiler's viewer, `src/components/profile/`, and the profiles servers upload to `/api/profiles` |
| `/plugins` and `/plugins/*` | The plugin directory's `/api/v1` routes: the plugins and mod ports, the creators, the Studio and the Admin pages, from `src/components/store/` |
| `/forums` and `/forums/<id>` | The [Forums](#forums) components in `src/components/store/forum*.tsx` call the directory's [`/api/v1/forum` and `/api/v1/forum/<id>` routes](../src/directory/routes.calx) |
| `/download` | GitHub Releases (`src/lib/releases.ts`) and each build's `nightly.json`, which `.github/workflows/nightly.yml` publishes beside the archives, read at most every 5 minutes; shows dated nightlies (last 30 days) with changelogs plus maintenance builds for older Minecraft versions. Its setup is `src/components/site/setup/` and `src/lib/setup/`, with Calcite's own defaults from `src/server/config.calx` by way of `src/lib/data.ts` |
| `/minecraft/<version>` | A page for each Minecraft version from 26.4.1 on that has a build, made from the same releases as `/download` ([Minecraft versions](#minecraft-versions)) |
| `/minecraft-motd-editor`, `/server-properties-generator` and `/pregeneration-calculator` | The tools for people who run a server, any server: `src/components/site/tools/`, with their texts in `src/lib/i18n/tools.ts` and its translations. The first two are the parts of the download page's setup |

### Languages

The site serves English at its plain address. Other languages use `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl` and `ru` as a prefix, such as `/ru/docs`. `next.config.ts` serves the plain addresses from `src/app/[locale]/` as `en`. The site's own text is in `src/lib/i18n/`: `server-*.ts` for what the server draws, `client-*.ts` for what runs in the browser, `store-*.ts` for the Store, and `profile.ts`, `profile-charts.ts` and `settings-docs.ts` with every language in one file. The `-en` files declare the types the others follow, so a key added there has to be added in every language. A docs page is read from its translation in `docs/i18n/` where there is one, and from the English file where there isn't.

Russian covers the site, the README, the operator guides, the plugin overview and the settings reference. Detailed plugin guides fall back to English. Russian is a website language only. The server still has nine languages and `DIRECTORY_LOCALES` lists the nine languages accepted for Store submissions.

The Store gives each plugin creator's own translations priority. If a field is missing, it uses the default text when that is in the reader's language, then the creator's English version, then the default. `sourceOf()` in `src/lib/store/listing.ts` estimates the language from characters and common words. It assumes English when the text is ambiguous.

When the browser supports the Translator API for a language pair, it can translate summaries, descriptions and release notes locally. Choose the target language on a listing or browse page, or use the translation button to download a language. When a page has more than one source language, the status shows whether the translation is partial. Each extra language download needs a click. You can start one directly under **Releases** for untranslated notes. The Store remembers when a reader chooses to see originals. Search matches both the original and the translated summary. Search engines and link cards get the creator's text.

`src/lib/store/translation.ts` keeps code, links, settings and known names intact. It uses the command list to identify subcommands and conservatively keeps likely arguments for unlisted commands. In Chinese and Japanese text it also keeps lists of options such as `toggle、on、off` intact. Put commands in backticks to make their boundaries clear. `src/components/store/translated.tsx` shows the translated text and status together, with a retry if translation fails or a download stalls for 30 seconds.

### Forums

Upgrade the directory with the forum off first. Older versions reject the entire `[forum]` section. Once the new version is running, enable the forum in the [directory settings](../src/directory/settings.calx) and restart the directory. Set `mode = "read_only"` to allow reading and searching while suspending all changes, including moderation.

```toml
[forum]
mode = "on"
```

Open **Forums** next to **Plugins** and **Creators** to search threads and replies using at least three characters. Filter results by area, plugin, version or type. Guides link to `/forums?area=guide` and downloads to `/forums?area=release`. Under **Discussions** on a plugin or mod port page, a comment starts a thread for the selected release or all versions. All ten site languages share the same posts. The interface text lives in `src/lib/i18n/forum-*.ts`.

Posts, GitHub logins and account IDs are public. Sign in through the Store to post, edit or delete your own messages, vote, save threads or report a post. Saving adds the thread to **Saved** without sending notifications. Whoever asked a question can mark a reply as the solution. When you delete the first post, any replies remain below a placeholder. Your post disappears from public views and search immediately. If someone reported it, admins retain the report, the text at the time and your account ID until they dismiss the report or erase the evidence.

Admins can open **Moderation** on a post to lock the thread, hide or delete the post, block the author, hide all of their posts or erase their forum data. Hiding the first post hides the whole thread, including replies by other people. **Blocked accounts** also lets admins block or erase by GitHub account ID. **Reports** opens the reported post even on a withdrawn release. Admins can compare the current text with the latest 20 reports and their reasons. See [Store operations](../docs/store-operations.md#forum) for blocks, erasure and webhooks.

When `sessionStorage` is available, drafts survive reloads in the same tab and stay separate by account. Posting or choosing **Cancel** clears the draft. Titles allow 110 characters. Messages allow 4,000 characters across 100 lines, with at most two consecutive blank lines. Comments and replies have no title.

For local development, use a separate store and keys. Run `calx src/directory/service.calx directory.toml` from the repository root. With the example listener, start Next from `site/` with `CALCITE_DIRECTORY_URL=http://127.0.0.1:8640 bun run dev`. Next forwards `/api/v1/*` to the directory.

The Store, docs and downloads check forum status in the browser with a four-second timeout and a ten-second cache. Links stay hidden until the first successful check. If a refresh fails, the tab keeps the last known mode so an open editor stays available. A successful `off` response hides discussions. The directory enforces access on every request.

Studio and Admin are prebuilt. Forum routes check status on the server with a 750 ms timeout. Thread pages also read the directory to set the page title and return HTTP 404 for missing or inaccessible threads. Use a trusted directory URL and keep these responses out of shared caches.

To test sign-in, serve both processes behind one origin. Set the directory's `public_url` to that origin with a trailing slash. Route `/auth/callback/directory` to the directory and register its full URL in both `sign_in.redirect_url` and the GitHub OAuth app. See [Store operations](../docs/store-operations.md) for the proxy and admin settings.

### Benchmark numbers

`scripts/data.ts` writes `src/lib/data.ts` from `bench/results/*.json` (Linux 3-pass worldgen runs in `terralith-linux.json`, `others-linux.json`, `worldgen-linux.json`, `pumpkin-worldgen-linux.json` and `others-worldgen-linux.json`, plus the real-client flights in `client-linux.json` or `client-windows.json`, and the disk space a pregenerated chunk takes in `pregen-disk-linux.json`) and from the light table in `bench/README.md`. If that table moves or changes shape the script stops with an error saying so, rather than build a page with wrong numbers. `src/lib/data.ts` is committed, so the site builds without running it, but `bun run build` always runs it first.

The SteelMC section uses separate paired runs for the release (`steelmc-worldgen-windows.json`) and the development build (`steelmc-26.4.1-worldgen-windows.json`). They stay separate from the warmed Linux curves and the time estimates in the pregeneration calculator. The benchmarks page reads both files from `bench/results` at build time and rejects missing passes, duplicate runs and incomplete squares.

A newly recorded run (`calx bench/worldgen.calx --record`, `calx bench/client.calx --record`, etc.) shows on the site with the next build.

### The guide

The pages in `docs/guide/` are plain Markdown and read fine on GitHub. On the site they're drawn by `src/lib/markdown.ts` and `src/components/markdown.tsx`, which handle what the repo's Markdown uses: headings, paragraphs, lists, tables, fenced code, quotes, links, inline code, bold and italics.

- A page's title and description come from its front matter. Without front matter, as in `docs/pregen.md`, the title is the first heading and the description is the first paragraph.
- Links to another file in the repo go to that file's page on the site if it has one, and to GitHub if not.
- A decision's id, such as D16, links to `docs/decisions.md`, or to the decision's own file in `docs/decisions/`, and shows what was decided when pointed at.
- A line holding only an HTML comment is a directive that the page fills in. `<!-- calcite.properties -->` becomes a table of every setting in `calcite.properties`, read from `default_text()` in `src/server/config.calx`. `<!-- differences -->` becomes the list of deliberate differences from `rig/differences/`.

To add a page, write it in `docs/guide/` with front matter and add it to the list under "Pages" in `docs/guide/README.md`.

### Text blues and code

Everything drawn is cobalt on paper, with every lighter blue a Bayer pattern. Text alone has six more blues, solid, as `--text-color-*` in `src/app/globals.css`, so they make `text-*` utilities and no fills or borders. Cobalt stays the signature: the mark, the name, headings, links, labels, buttons, nav and numbers. Running text, which is `p`, `li`, `td`, `dd`, `blockquote` and `figcaption`, takes the deep blue (`--read`) by itself, and inside `text-paper` both go to paper. The brand guide's Colour section lists each blue, what it's for and its contrast on paper, all at least 4.5:1.

The dark theme is the same two colours the other way up, a light cobalt on navy: `:root[data-theme='dark']` in `globals.css` sets them, and `scripts/tiles.ts` writes the tiles a second time in them. The site is light, whatever the system's setting, until someone picks dark with the button in the header, which is kept in the browser (`src/lib/theme.ts`). `ThemeScript` sets `data-theme` before the first paint. A canvas takes its ink from `live()` in `src/lib/dither/ink.ts`, never `INK`, which is the light theme's and what share pictures and downloads are made in. A change of theme recolours every canvas on the page where it is, and the drawings of blocks from `slab.ts` are drawn again: in the dark theme a face is as bright as it's lit, so caves and deep stone stay dark. Something that has to keep the light theme's colours on both, such as the store's picture viewer, has the class `light`.

`CodeBlock` highlights code in those blues when its `lang` is one `src/lib/highlight.ts` reads: Calx, shell, PowerShell, `.properties`, TOML or JSON. It's a small tokenizer, a line at a time, with Calx's keywords taken from `calx/compiler/src/lexer.h`. Keywords and the keys of `.properties`, TOML and JSON are cobalt, names being called are 500, strings are toward ice, numbers and annotations azure, types indigo, punctuation soft and comments faint. Other languages, and `text`, are drawn plain.

### The download page's setup

Under the plain download, "Configure a server" (`src/components/site/setup/setup.tsx`) makes a server's files before it's downloaded, in three steps: the server, its settings, and a review with the download. It starts from a preset (vanilla, friends, creative, hardcore, public, flat test) and offers the settings a new server needs on its first day, each a key Calcite reads: the name, the MOTD with `&` colour codes, the icon, game mode, difficulty, hardcore, players at once, spawn protection, the world's type, seed and folder, structures, the view and simulation distances, online mode, the whitelist, the port, pausing when empty, the login throttle and the console dashboard. A preset sets how the game plays and who gets in, never the name, the MOTD, the icon, the players or the port. `src/lib/setup/settings.ts` holds the presets and writes the files:

- `server.properties`, with the keys the setup decides, sorted as vanilla writes them, and the MOTD's section signs and anything past ASCII as `\u` escapes, which read the same whether the file is read as UTF-8 or ISO-8859-1. Calcite adds every other key when it first starts.
- `whitelist.json` with every player listed, and `ops.json` with those marked op, at level 4, each only when there's someone in it. In online mode each player's UUID is their account's; in offline mode it's made from the name, as vanilla's `UUIDUtil.createOfflinePlayerUUID` makes it (`offlineId()`, with MD5 from `src/lib/setup/md5.ts`).
- `calcite.properties`, only when the dashboard or the throttle isn't at its default: Calcite's own default file, with those two values in place, so its comments come too. `scripts/data.ts` copies that default text from `default_text()` in `src/server/config.calx` into `src/lib/data.ts`, since the page is regenerated where only `site/` is deployed.
- `server-icon.png`: any image, scaled to 64 × 64 on a canvas, either filling the square with its middle cut out or fitted whole on a clear ground, and without smoothing when it's that small already, as pixel art is.

The download button is in the review step, with the files that go into the archive and how to start the server.

Beside the steps, sticky on a wide screen, the server is drawn as the game's server list shows it, with the MOTD's colours and formats, over a summary of its settings, and each file is shown as it'll be written. A name typed under Players is looked up as typing stops, through `/api/player/[name]` (`src/app/api/player/[name]/route.ts`), since Mojang's API sends no CORS headers. That route asks Mojang for the account's UUID and its skin, for the face, which the page cuts out of the skin with CSS so it needn't read the image across origins. Answers are kept a day, and a name with no account ten minutes. Players that come from a link are looked up for their faces, and a UUID from the link stays even if the name has since passed to another account.

The download is the real release archive with the files added, put together in the browser by `src/lib/setup/archive.ts`. GitHub's release downloads send no CORS headers either, so `/download/archive/[...path]` (`src/app/download/archive/[...path]/route.ts`) passes the archives through (resolving `/download/archive/<file>` to the latest dated nightly), and nothing the setup sets is sent to it. The zip's entries are copied as they're compressed, renamed from `calcite/` to the server's folder, and the files are stored after them with a new central directory. The tar.gz is unzipped with the browser's `DecompressionStream`, its headers renamed and their checksums made again, the files appended as ustar entries and the whole zipped again with `CompressionStream`. The executable's mode stays as it was. "Download settings only" zips the files alone, for a server that's already set up.

"Copy a link to this setup" puts what differs from vanilla's defaults in the address's fragment, which a browser never sends to a server, as base64url JSON; the icon stays out, being too big for an address. Opening such a link fills the setup in and scrolls to it, each value checked against its type and range as it's read.

The MOTD editor and the `server.properties` generator are made of the same parts: `appearance.tsx` for the MOTD and the icon, and `options.tsx` for the settings. Everything in those two files is vanilla's. Calcite's own settings, the login throttle and the dashboard, are only in `setup.tsx`, and `files()` without Calcite's defaults leaves `calcite.properties` out. The generator opens and copies the same links as the setup, so it can hand its settings to the download page.

The pregeneration calculator counts chunks as `/pregen` does (`src/lib/pregen.ts`) and takes its speeds from `DATA.worldgen` and its disk space from `DATA.pregenDisk`.

### Minecraft versions

`src/lib/versions.ts` makes a page for every Minecraft version from 26.4.1 on that a nightly or a stable release on GitHub is for. The first build of a new version brings its page, in every language, its sitemap entry and its link on `/download` within about five minutes, without a deploy. The pages are drawn on each visit, since the versions aren't known when the site is built. `fetchMinecraftVersions()` in `src/lib/releases.ts` finds them, and the pages' texts are in `src/lib/i18n/versions.ts`.

What changed in Calcite for a version and what's missing can go in `docs/versions/<version>.md`, with its translations in `docs/i18n/`. Each second-level heading becomes a section of the page. Without the file the page leaves those sections out. The file alone doesn't make a page.

An older version's page says which version is newest and links to it. Its nightlies are deleted after 30 days, and it stays while its last stable release is among the 120 newest builds on GitHub. After that its address leads to the newest version's page. When GitHub doesn't answer, only the page of the version in `DEFAULT_RELEASE_LINE` can be drawn, without its builds, and the others give an error instead of a 404.

### The home page's world

The hero fills the first screen with a forest flown over. The flight itself, the camera, the chunks loading and the pacing, is `src/lib/brand/hero.ts`, which has no DOM in it. It runs in a worker, `src/lib/brand/hero.worker.ts`, on an OffscreenCanvas that `src/components/flyover.tsx` hands over, so drawing never holds up the page's scrolling or input. Where a worker can't draw, it runs on the page instead, and the same happens if the worker fails to start. The component makes a new canvas each time it mounts, since a canvas can be handed over only once. It's a new world on every visit, from a random seed, generated a chunk at a time by `src/lib/brand/blocks.ts`: rolling grass hills, rivers and lakes, sand on the shores, oaks and birches in vanilla's shape. Chunks load around the camera nearest first at the rate of the fastest recorded worldgen run, `DATA.worldgen.runs`' last, so the view fills in a fraction of a second. A chip in its corner says how many have loaded, and the buttons beside it make a new world and pause the flight. It's drawn as voxel-space, one ray a screen column, with each block's top and sides shaded apart, fog toward the edge of the view and a flat layer of clouds. The camera flies where the pointer points: left or right of the middle of the picture turns the flight, faster the further out (at most 0.9 radians a second, at the picture's side), past a little room in the middle that flies straight, and the view leans a little into the turn. The flight keeps 24 blocks over the ground ahead whichever way it goes. On a touch screen a sideways drag steers. With no pointer the flight drifts on its own. Chunks load around wherever the camera has turned.

Each ray walks the block grid, visiting every block it crosses once, from the distance it comes in to the distance it leaves, so faces are drawn from their exact edges. Each column of blocks is one 32-bit word, so a ray reads memory once a block. A column stops once nothing in view could rise above what it has drawn. Every pixel is worked out once and written straight into the canvas's image as ink or nothing, with the edges' fade and the Bayer threshold folded into one table a row, so there's no tone buffer, no fade pass and no dither pass. The sky and clouds are worked out only where the land leaves them showing. The chunk store, about 2.4 MB for a window of 32×32 chunks, is allocated on first use rather than when the module loads.

The flight is paced to what a frame costs, so it doesn't drain a phone. In V8 on a fast desktop CPU, a frame takes about 1.8 ms at a phone's size, 5.3 ms at a laptop's, 6.5 ms at a desktop's and 14 ms at 4K, against 2.8, 7.6, 9.7 and 25.5 ms before the renderer was rewritten. A chunk takes about 40 µs to generate, and a frame generates at most 4 ms of them. On a screen big enough for more than 240,000 cells, the cells grow a pixel so the frame rate holds. It runs at 60 frames a second while a frame takes under 12 ms, 30 when it takes more and 20 past 24, and never more than 30 on a touch screen. The pointer's easing goes by time rather than by frame, so the camera turns as quickly at 30 frames a second as at 60.

With the flight in a worker, the page's main thread stays free. Measured on the production build in headless Edge over 8 seconds with the CPU slowed 4×, the page's frames came a median of 5.3 ms apart with four long tasks, all while loading. With the flight on the main thread they came 52 to 58 ms apart, with 79 to 91 long tasks blocking it for 5.2 to 5.6 of the 8 seconds. A touch screen's flight also rests after 30 seconds without a touch, holding its last frame, and a touch starts it again. With reduced motion, or with the browser's Save-Data on, it draws one still frame with the whole view generated. It stops whenever it's off screen or the tab is hidden.

### The strip of steps and the ground

Under "How we check vanilla parity" a strip of a world runs across the window (`src/components/site/gen-steps.tsx`), each chunk a step further through vanilla's generation than the one to its left: structure starts, biomes, noise, surface, carvers, features and light, with chunks not yet begun to the left and finished ones to the right, out to the window's edges. The steps start on the frame's left edge, one to a chunk, with the rig's count of cases for each under it. Each step's chunk replays its step every 6.4 seconds, a little after the one before: a structure's box is drawn edge by edge, biomes arrive a 4×4 quart at a time, stone rises, grass and sand sweep across, a tunnel is bored along the chunk's front, ores are set and oaks grow log by log and then leaves, and light darkens the caves and the ground under the trees. Pointing at a chunk holds it finished. Each step's name is a button that shows the whole strip at that step, with a line on what the step does; pressing it again, or "All stages", goes back. With reduced motion every chunk is drawn finished. Where seven chunks don't fit at a readable size, as on a phone, the strip scrolls sideways.

The world and its drawing are `src/lib/brand/slab.ts`, which has no DOM. The world is made once, with each step's blocks kept, and when each block changes within its step, so a chunk part way through a step is a lookup. The drawing is oblique: a block's front is square and its top and right side are seen at half depth. Faces are toned from above (tops lightest, right sides darkest) on the 4×4 Bayer matrix, aligned to the screen so a slanted top doesn't shear into stripes, and each block kind has its own marks: grass's ragged band down the sides and tufts on top, ore lumps, bark, holes in leaves, ripples and level lines on water, pebbles in gravel. Every cell keeps which plane of which block it shows and how near it is, and wherever two neighbouring cells differ the nearer gets an ink edge. So a terrace, a tree, an ore or a cave's mouth is a shape with an outline rather than a field of dots, and chunk borders show on the ground as the game's chunk-border view draws them. A face that looks into air under the ground is in a cave, and dark. The blocks are drawn nearest first, each face filling only the cells nothing nearer has, so a hidden cell is never worked out. On a fast desktop CPU a frame of the strip at 1920 px wide takes about 4 ms to draw, and about 6 ms with copying it to the canvas in a development build. It draws at most 15 frames a second, since blocks change one at a time, skips a frame in which no chunk has moved, and stops when it's out of view.

The footer's ground (`src/components/site/ground.tsx`) is a cut through another world from the same file, seen square on, from the treetops to bedrock, as wide as the window. It draws the first four blocks back, fainter in the open the further back they are, and the far walls of any cave or tunnel behind them, dark. Holding the pointer on a block mines it: ten stages of cracks (`cracks()` in `slab.ts`), for about as long as a hand takes on that block, from 0.3 s for leaves to 2.6 s for deepslate. Then the block is gone and what's behind it shows, and if the pointer is still held the next one starts after a quarter of a second, as in the game. Bedrock and water can't be mined. The block under the pointer has a crisp outline, ink round it and paper just inside, so it shows on any block. The count of blocks mined replaces the hint in the corner. The world is made once the footer is within half a screen of the view, and the cut is drawn again only when something changes.

### World generation: the squares

Under "World generation" five squares run across the window (`src/components/site/pregen-race.tsx`): Calcite, Pumpkin, C2ME, Paper and vanilla generating the worldgen benchmark's area, 128 chunks a side, the same world from above in each, a dot a chunk. Each fills at the rate that server recorded, from `DATA.worldgen` or, with the data packs switch on, `DATA.packs`, which has no Pumpkin run and so four squares, in real time. At 32 threads Calcite's is whole in about 3 seconds while vanilla's takes over a minute. The chunks come a region file's 32 × 32 at a time, the middle regions first, as pregen and Chunky go, and within a region in no order, as generator threads finish them. A chunk not yet made shows a sparse grid of dots. Under each square are the server's name, its chunks a second and how far it has come, then how long the whole area took.

The picture is the brand's world from above (`src/lib/brand/terrain.ts`), as `Relief` draws it: water, shores, contours and the light on the slopes, at a cell a chunk, made once when the squares first come into view. Each square is a whole number of screen pixels a chunk, as many as fit its column. The clock runs only while the squares are on screen, and stops once the slowest has finished. Changing the thread count or the packs, or "Generate again", starts it over. With reduced motion every square is whole. Under them, "Pregeneration time" (`src/components/site/pregen-plan.tsx`) estimates how long a radius takes at the same rates.

### Restarts and crashes

The section after world generation is hot restarts and crash recovery: a lead, two lanes of ticks and a stats row. The numbers are from `docs/hosting.md`. `uptime()` in `src/lib/repo.ts` reads two of its tables: the `restart` row of "How long it takes", and the crash runs in "What a crash costs a player" with the line under it that says how many runs each column had. If one moves or changes shape the build stops with an error saying which, rather than show numbers the doc no longer has. A new measurement in the doc reaches the page with the next build. The "items lost or duplicated: 0" tile shows only while the doc's table says none were. Everything else about restarts and crashes is on the docs page.

The lanes (`src/components/site/restart-strip.tsx`) draw a tick as it happens, 20 a second, the newest at the window's right edge, each a bar that moves left a step a tick. The upper lane is Calcite's and the lower one stops and saves as vanilla does. The line under a lane is its players' connection. "restart" freezes Calcite's lane for the measured freeze, about three ticks, with its line unbroken, and stops the lower lane, whose line goes to a dot a tick until "Start it again" is pressed. "Crash it" draws the ticks a crash rolls back half-tone, a third of a second in Calcite's lane and everything in view in the lower one, then holds Calcite's lane for the seconds players took to be back in play. What happened is said over each gap and moves with it. The page opens with a restart a few seconds back and the lower lane started again since, so the lanes say what they're for before anything is pressed. Left alone for nine seconds, or as little as five in a narrow window, the page restarts them itself, and starts the lower lane again two and a half seconds later, a wait that stands for someone doing it by hand and isn't a measurement. They run only while on screen. With reduced motion they're still, with a restart and a crash already drawn, and the buttons are gone.

### The scenarios

Compatibility search opens a scenario's notes and step definitions on the site. `bun run data` generates these details from `src/rig/session.calx` into `public/generated/scenarios/`. Run it again after editing the rig while developing the site. The definitions describe coverage, not test results.

### The guides' icons

The three links beside the compatibility search, to moving a world, multithreading and plugins, each have a 16-cell icon from `src/lib/brand/icons.ts`, drawn on the server at 32 px. `guides` in the page names them.

### calcite.properties

`defaultCalciteProperties()` in `src/lib/calx-text.ts` puts together the file `default_text()` in `src/server/config.calx` writes, as Calx would: escapes undone and each `{NAME}` filled in from the file's `const NAME: str`. Anything else in braces stops the build. The download page's setup ships it, by way of `src/lib/data.ts`, and the configuration page's table of settings is made from it (`calciteSettings()` in `src/lib/repo.ts`). In that table, a comment that names two settings is each one's, and a setting with no comment of its own, such as a message's text under the setting that turns the messages on, says which setting it goes with.

### The 404 page

An address with no page (`src/components/site/not-found-view.tsx`, from `src/app/[locale]/not-found.tsx` and `src/app/global-not-found.tsx`) shows a strip of a finished world across the window with one chunk missing in the middle, the chunk the address would be in (`src/components/site/lost-chunk.tsx`). A hash of the address picks the world's seed and the chunk's coordinates, within the world border, so each wrong address is somewhere else. After a moment the server generates the chunk anyway, a step every 1.25 s, as the home page's strip shows them, while a log under it ticks each step off. Its structure is the page's number: structure starts reserves its box, and features builds "404" in bricks a course at a time (`build()` in `slab.ts`). Its chunk is levelled first and kept clear of trees (`open` in the `Slab` constructor), as the game's terrain adaptation levels the ground around a village, so the number stands on flat grass against little else. The other chunks are drawn under half strength with dotted edges (`focus` in the view), so the eye goes to the hole. "Generate it again" replays the steps, and "go somewhere else" goes to another address that isn't a page, `/nowhere/` and six random letters, so another world. With reduced motion the chunk is drawn generated, with the whole log.

### No roadmap

The site has no roadmap. `/roadmap` redirects to the home page (`next.config.ts`), and links in the docs to `docs/PLAN.md` go to it on GitHub. The plan's phases are still read from `docs/PLAN.md` (`phases()` in `src/lib/repo.ts`): a phase has passed once every gate in its section is ticked. `/docs/plugins` says API 1.0 isn't final until Phase 7 has passed. A plan with no table of phases, or a phase with no gates, stops the build.

### Search and link previews

Each public page's title is its own name and then ` · calcite Minecraft server` in the page's language (`site.suffix` in `src/lib/i18n/server-*.ts`), the words people search with; the home page's is `site.title` there. Its description is cut to 160 characters, at a sentence's end where one ends late enough, so a search result shows all of it. The benchmarks, plugins, download and profiler pages have their titles and descriptions under `pages` in the same files; the docs take theirs from each page's front matter, or its heading and first paragraph. `meta()` gives every page its canonical address and the same title and description for link previews.

Every page has its own card, the picture a link to it shows: the mark and the name, the section, the page's title and what it's about, over a strip of the world, from `src/lib/og-card.tsx`. A plugin or mod port with a gallery shows its first gallery image instead, cropped as its banner is, and one without a gallery has its icon on the card (`src/lib/store/og.tsx`). Each page's `opengraph-image.tsx` sits beside it, since a page that sets its own preview text no longer inherits a card from above it; the docs' pages share one, `docs/[slug]/opengraph-image.tsx`, made for each page as the site builds. `meta()` gives each card its alt text, the page's title and description in the page's language. `generateImageMetadata` could too, but with it Next moves the image to another address and leaves the slug to request time, and the card can't read the docs from outside `site/` once it's deployed (CAL-171). The home page's card, `src/app/opengraph-image.tsx`, has the name large instead, and `[locale]/opengraph-image.tsx` draws the same card in each language.

Each page also says what it is in structured data, a JSON-LD script from `src/lib/ld.tsx`. The home page describes the site, Aaen Studios and Calcite itself, as software for Minecraft: Java Edition under the MIT License, linking the repository's LICENSE. Every other page gives its trail from the home page (`trail()`), and the docs' pages are articles about Calcite (`article()`), with the site and the studio again, as a search engine reads each page alone. A page of the docs is an article in link previews too, and it and the sitemap say when its file last changed in git (`changed()` in `src/lib/repo.ts`). The Store's image has no git history, so a deploy writes the dates to `site/changed.json` from the operator's checkout while it builds. In a shallow clone, as a host may build from, there's no date, since a file untouched since the clone's oldest commit would look as new as that commit.

`src/app/manifest.ts` tells a browser or a phone's home screen the site's name, icons and paper.

The repo README's banner, drawn by `scripts/banner.tsx`, is 1600 by 600: the name, and under it the home page hero's own flight, its first frame over the world `BANNER_SEED` makes (`firstFrame()` in `src/lib/brand/hero.ts`), which shares the hero's look, so a change to the hero shows in the banner the next time it's drawn. It's drawn twice, ink on paper for GitHub's light theme and paper on ink for its dark one. The name is the only text in it, since the README's own text can be translated and read on a phone. The brand guide draws the same header live.

The README's world generation chart, drawn by `scripts/readme.tsx`, comes in both themes and in two layouts, one for a phone. GitHub picks one of the four from the README's `<picture>`. Run `bun run readme` after a benchmark: `src/lib/readme.test.ts` fails while the chart, the table under it or the README's other measurements differ from `bench/results` and `bench/README.md`.

Social status posts (`scripts/post.tsx`) share the same fonts, Bayer dither, chart reveal, progress bar and voxel flight. Pass a JSON spec from `scripts/posts/` (`bun run post -- scripts/posts/phase-6.json`, with `--png`, `--mp4`, or `--out <prefix>` optional) to write a 1600 × 900 PNG and a 30 fps H.264 MP4 into `build/posts/`.

## How it's laid out

```text
src/app/[locale]/        the public pages in every language, with their root layout, header and footer
src/app/(internal)/      the brand guide and the component sheet (*.internal.tsx)
src/app/api/             player lookups, uploaded profiles and releases.json
src/app/download/        the release archives, passed through from GitHub
src/app/                 icons, the site's card, robots.txt, the sitemap and the 404 page outside [locale]
src/components/ui/       the components, each drawn in the brand's dither
src/components/site/     pieces of the public pages: the header, the footer and its ground, the strip of steps, the charts, the page and docs navs
src/components/profile/  the profile viewer
src/components/store/    the Store, Forums, Creator Studio and Admin
src/lib/                 the brand's math and tiles, the Markdown parser, what's read from the repo
src/lib/i18n/            the site's text in each language
scripts/                 data.ts, tiles.ts, banner.tsx, readme.tsx, chart.tsx and chart/, post.tsx and posts/
```

The internal pages' files end in `.internal.tsx`, which `next.config.ts` only counts as a page extension under `next dev` or with `CALCITE_INTERNAL=1`. A production build doesn't see them at all.

The footer's bottom bar credits Aaen Studios, which makes Calcite and Calx, and links to its site, `SITE.studio` in `src/lib/site.ts`. The studio's mark, in `src/components/aaen-mark.tsx`, is traced from `logo-mark.png` on aaenz.no and drawn in the footer's ink. Calx's site has the same credit.

### The frame

The public pages span the window. Their content sits in a frame up to 1920 px wide (`--frame` in `src/app/globals.css`), with `--side` between it and each edge of the window: the gutter on a narrow screen, and whatever is left over on a wider one. The `wrap` utility pads a block by `--side`, so its content is in the frame. Paragraphs keep their own measure, about 60 to 70 characters, however wide the frame gets. The extra width goes to structure:

- The home page's world generation, restarts and parity sections are each a `Band` (`src/components/site/parts.tsx`), whose dotted rule runs from one edge of the window to the other.
- A wide head is split as the hero is, with the title on the left and the lead on the right: `SectionHead` with `split`, and `PageHead`. Anything beside a table or a chart under such a head uses the same columns (`SPLIT_XL`), so text in the right-hand column starts on the lead's line down the whole page.
- The `bleed-r`, `bleed-l` and `bleed` utilities take something in the frame out to the window's edge. The home page's stats run their rules across the window (`Stats` with `bleed`), as do the squares, the restart and crash lanes, and the strip of steps, whose chunks run out to both edges.
- On a wide screen the benchmarks page lists its sections in a sticky column on the left (`src/components/site/page-nav.tsx`), marking the one being read. On a narrower one they're a row of chips under the head.
- The footer's ground runs from one edge of the window to the other and stands on the bottom bar's rule.

The docs, being for reading, keep the old 1200 px frame, as do the internal pages: an element with `data-frame="narrow"` sets `--frame` and `--side` again for everything in it. The header and footer still span the window there.

### Speed

PageSpeed Insights gave the home page 100 for performance on desktop and 99 on mobile on 2026-11-05, and 100 for accessibility, best practices and SEO on both. Lighthouse 13.6 run locally on the production build gives the same. What it still points out, and why it stays:

- **Render-blocking CSS.** The stylesheet is one file, about 15 KB compressed. Next's experimental `inlineCss` would put it in the HTML instead, but three times over, once as `<style>` and twice in the RSC payload, so 104 KB of HTML became 328 KB. On Lighthouse's mobile run the first paint then came 120 ms later and blocking time went from 24 to 123 ms, so it's off (`next.config.ts`).
- **Legacy JavaScript, 14 KiB.** Next's own polyfill module, which every app gets. It checks for each feature before adding it, so a current browser runs none of it.
- **Unused JavaScript, 28 KiB.** In React and Next's shared chunk.
- **A long task about 3 s in.** React hydrating the page, about 25 ms on a fast desktop CPU.
- **Non-composited animations, on mobile.** The marches (`march-8` and `march-16` in `globals.css`) are the work-under-way patterns on the "running" tag and a busy button. That run was made when the home page still had the roadmap's phase strip, whose phase in progress marched too. Where a CSS pixel is a whole number of the screen's pixels, as at 100% and 200%, a march slides a `::before` with a transform, which the compositor runs without painting. Elsewhere, as at 125%, 150% or Lighthouse's emulated 175% phone, the compositor resamples that layer and the dots blur: up to 78% of a cell's pixels came out neither ink nor paper. So there the background moves instead, as it always did, painted on the main thread. `MarchWatch` (`src/components/ui/march-watch.tsx`) holds every march still while it's off screen, so a tag far down the page doesn't have the page painted 12 times a second.

Bricolage Grotesque is loaded with its weight and optical-size axes only. The type is never condensed, and the width axis was 54 KB of the 131 KB font file.

The panels of `Tabs` dissolve in only when picked, not as the page loads.

Every page also sends `Strict-Transport-Security` for the domain and its subdomains, `Cross-Origin-Opener-Policy: same-origin`, and a content security policy that allows no plugins, no `<base>`, forms only to this site and no framing. It doesn't restrict scripts: that would take a nonce on each of Next's inline scripts, which makes every page dynamic. HSTS isn't marked `preload`, since getting on browsers' preload list is a separate request that's hard to undo.

## Deploying

See [Store operations](../docs/store-operations.md) for the Store's directory service, private deployment, and backups.

The site is self-hosted on Elliot's VPS behind Cloudflare; any host that runs Next.js 16 works.

- **What it needs:** the whole repo checked out, since the site reads `../docs`, `../bench`, `../cases`, `../plugins`, `../rig` and `../src` as it builds. Then `bun install` and `bun run build` in `site/`, and `next start` to serve it.
- **Environment:** `CALCITE_DIRECTORY_URL`: the plugin directory service's address. Without this address the store is empty. The server caches listings and publisher profiles from `/api/v1` for 60 seconds. Plugin pages check credits on each visit and omit them if the directory is unavailable. Creator pages check profile visibility on each visit. A 404 hides the profile. If the check fails, only owners of listed plugins can appear from the profile cache. `CALCITE_PROFILES_DIR` (optional; defaults to `os.tmpdir()/calcite-profiles`). Set it to a persistent shared directory on the VPS (for example `/var/lib/calcite-profiles`) so uploaded profiles survive blue-green deploys. Also keep the origin locked to Cloudflare (upload rate limiting trusts `cf-connecting-ip`) and cap `/api/profiles` request bodies to 4 MiB at the reverse proxy. `GITHUB_TOKEN` (optional) is sent with the download page's calls to GitHub's releases API. The site's address, `https://calcitemc.com`, is `SITE.url` in `src/lib/site.ts`; canonical links, the sitemap, robots.txt and the cards' addresses use it from every build, local ones included. The studio's Publishing page gives this site's `/mcp` as the MCP endpoint, so the reverse proxy sends `/mcp` to the directory, as it does the studio's `/api/v1` calls. In `bun run dev` there's no proxy, so `next.config.ts` sends `/api/v1` to `CALCITE_DIRECTORY_URL` itself.
- **When it deploys:** the site is the Store's `site` container. The Store's update timer checks main every 10 minutes and deploys it when something the Store is built from has changed since the live commit: `site/`, what the site reads of the rest of the repo (the table above's sources), or the directory. Automatic deploys start at least 10 minutes apart. `docs/decisions.md` isn't among those sources, since it only names the decisions a page cites, and a page that cites a new one changes itself. A decision's own file in `docs/decisions/` is, like the rest of `docs/`. Not among them either is `src/rig/session.calx`: the home page's scenarios go out with the next change that counts. A deploy that fails, or whose site doesn't answer afterwards, is rolled back, and updates then wait for a deploy by hand. So does a change to `deploy/store/`, the directory's catalog format or the Store's `.env`. See [Automatic updates](../docs/store-operations.md#automatic-updates).

The Store deployment uses `STORE_BUILD=public` to include the Store without the brand and component pages. `STORE_PRIVATE=0` removes the staging password gate without enabling indexing.

Until `STORE_INDEXABLE=1` is set and deployed, Store pages including `/forums` say `noindex, nofollow` and the sitemap leaves them out. Individual threads, Creator Studio and the admin pages stay `noindex` either way.

Outside the Store, pages are static except `/download`, which is regenerated in the background when it's more than 5 minutes old, and `/github`, `/minecraft/[version]` and `/profile/[id]`, which are drawn on each visit.
