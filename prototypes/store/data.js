// Sample data for the store prototypes. Shapes follow plugins/directory/entry-v1.schema.json:
// one entry per approved release, with targets, capabilities and compatibility rows.
// Hashes are made up from the id and version so they look real and stay stable.

(function () {
	function sha(s) {
		let out = '';
		let h = 2166136261 >>> 0;
		for (let round = 0; out.length < 64; round++) {
			for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
			h = Math.imul(h ^ round, 2246822507) >>> 0;
			out += h.toString(16).padStart(8, '0');
		}
		return out.slice(0, 64);
	}

	const MC = [
		{ v: '26.4', protocol: 778 },
		{ v: '26.3', protocol: 775 },
	];
	const CALCITE = ['0.1.1', '0.1.0'];

	const TARGETS = [
		{ key: 'linux-x64', label: 'Linux x64', short: 'Linux x64' },
		{ key: 'linux-arm64', label: 'Linux ARM64', short: 'Linux ARM' },
		{ key: 'windows-x64', label: 'Windows x64', short: 'Win x64' },
		{ key: 'windows-arm64', label: 'Windows ARM64', short: 'Win ARM' },
		{ key: 'macos-arm64', label: 'macOS Apple silicon', short: 'macOS' },
		{ key: 'plugin.wasm', label: 'WASM, any platform', short: 'WASM' },
	];

	const BADGES = {
		'WASM Sandboxed': {
			short: 'Sandboxed',
			means: 'Runs with limited memory and access only to the capabilities you allow.',
			trust: 'No trust setting needed.',
			level: 0,
		},
		'Safe Native Calx': {
			short: 'Safe native',
			means: 'Built without unsafe Calx or C code, but runs inside the server without a sandbox.',
			trust: 'Loads only if you add its id to trusted-plugins.',
			level: 1,
		},
		'Trusted Native': {
			short: 'Trusted native',
			means: 'Native code that uses unsafe Calx or C libraries. It can do anything the server process can.',
			trust: 'Loads only if you add its id to trusted-plugins. Install only if you trust the publisher.',
			level: 2,
		},
	};

	// Capabilities 0 to 8 are granted on request (CAPS_GRANTED = 0x1ff in src/plugin/abi_v1.calx).
	// The rest need the owner's grant in plugins/capabilities.toml, unless the plugin is trusted.
	const CAPS = {
		events: { label: 'Reacts to game events', grant: false },
		commands: { label: 'Adds commands', grant: false },
		world_write: { label: 'Changes blocks and entities', grant: false },
		player_admin: { label: 'Manages players (permissions, kicks, gamemode)', grant: false },
		persistence: { label: 'Saves data with players, chunks and worlds', grant: false },
		messaging: { label: 'Sends messages between regions', grant: false },
		virtual: { label: 'Shows players blocks, entities or menus that only they see', grant: false },
		files: { label: 'Reads and writes files in its own folder', grant: false },
		sqlite: { label: 'Keeps its own SQLite database', grant: false },
		registries: { label: 'Adds new blocks, items or entity types', grant: true },
		providers: { label: 'Replaces a game system, such as world generation', grant: true },
		dynamic_worlds: { label: 'Creates and unloads worlds while running', grant: true },
		console: { label: 'Runs console commands', grant: true },
		net_http: { label: 'Makes web requests to the internet', grant: true },
		sockets: { label: 'Opens network ports and connections', grant: true },
		raw_packets: { label: 'Reads and changes network packets', grant: true },
		auth: { label: 'Handles player logins', grant: true },
		modded_clients: { label: 'Talks to modded clients', grant: true },
	};

	const CATEGORIES = ['Teleport', 'Chat', 'Gameplay', 'Protection', 'World', 'Admin', 'Integrations', 'Libraries'];

	const ALL_SAFE = { 'linux-x64': 'Safe Native Calx', 'linux-arm64': 'Safe Native Calx', 'windows-x64': 'Safe Native Calx', 'windows-arm64': 'Safe Native Calx', 'macos-arm64': 'Safe Native Calx' };
	const WASM = { 'plugin.wasm': 'WASM Sandboxed' };
	const both = Object.assign({}, ALL_SAFE, WASM);

	const P = {
		thimble: { name: 'Thimble Tram', handle: 'thimbletram' },
		brim: { name: 'Felt Parliament', handle: 'feltparliament' },
		nimbus: { name: 'Nimbus Dept.', handle: 'nimbusdept' },
		ink: { name: 'Ink & Antler', handle: 'inkantler' },
		fern: { name: 'Fern Clerk', handle: 'fernclerk' },
		keel: { name: 'Kitewharf', handle: 'kitewharf' },
		crease: { name: 'Creaseworks', handle: 'creaseworks' },
		skillet: { name: 'Copper Crumb', handle: 'coppercrumb' },
	};
	function compat(rows) {
		return rows.map((r) => ({
			mc_version: r[0],
			protocol: MC.find((m) => m.v === r[0]).protocol,
			server: { calcite_version: r[1], dependencies: r[2] || {} },
			players: r[3] || 'no_client_install',
		}));
	}
	const STD = compat([['26.4', '0.1.1'], ['26.4', '0.1.0'], ['26.3', '0.1.0']]);
	const NEW = compat([['26.4', '0.1.1'], ['26.4', '0.1.0']]);
	const NEWEST = compat([['26.4', '0.1.1']]);

	function rel(id, version, date, size, opts) {
		return Object.assign(
			{
				version,
				date,
				size,
				sha256: sha(id + '@' + version),
				api_version: '1.0',
			},
			opts,
		);
	}

	const plugins = [
		{
			id: 'pillowferry', name: 'Pillow Ferry', category: 'Teleport',
			summary: 'Fall asleep with a ticket under your pillow. Wake up at a distant inn.',
			about: [
				'Hang a bell above a spare bed and run `/inn name Orchard`. Ring it with a piece of paper to print a **one-way ticket**.',
				'<figure><img src="../media/cabin6.webp" alt="A clearing in a cherry grove"><figcaption>Orchard Inn at dusk</figcaption></figure>',
				'## Night crossings',
				'Sleep with a ticket in your offhand to board the ferry. If every bed at the other end is taken, you keep your ticket.',
				'| Setting | Default |\n| --- | ---: |\n| Guests per crossing | 3 |\n| Departure | Midnight |',
				'<details><summary>Example timetable</summary><pre><code>guests = 3\ndeparture = "midnight"</code></pre></details>',
			],
			publisher: P.thimble, license: 'MIT', submission: 'byo_ci', sprite: 'house',
			coCreators: [P.fern.handle, P.keel.handle],
			capabilities: ['commands', 'events', 'persistence', 'world_write'],
			commands: ['/inn name <name>', '/inn departures', '/inn close'],
			chat: [['cmd', '/inn departures'], ['info', 'Orchard Inn: 2 beds left on the midnight ferry.'], ['ok', 'Your ticket is tucked under the pillow.']],
			releases: [
				rel('pillowferry', '1.2.0', '2026-12-02', 412800, { targets: both, compatibility: STD, notes: 'Refund tickets when an inn is full.' }),
				rel('pillowferry', '1.1.0', '2026-11-18', 398100, { targets: both, compatibility: STD, notes: 'Departure bells now ring twice before midnight.' }),
				rel('pillowferry', '1.0.0', '2026-11-03', 371900, { targets: both, compatibility: compat([['26.3', '0.1.0']]), notes: 'First overnight crossings.' }),
			],
			pending: { version: '1.3.0', submitted: '2026-12-12', note: 'Adds return tickets for two.' },
		},
		{
			id: 'mothmail', name: 'Mothmail', category: 'Chat',
			summary: 'Send a whisper by moth. It waits in the nearest lantern until dusk.',
			about: [
				'Name a lantern after a friend and whisper into it. At sunset a moth carries your note to the lamp closest to them.',
				'Miss a delivery? Look for a pair of wings circling the flame. Extinguish the lamp to read the note in private.',
			],
			publisher: P.thimble, license: 'MIT', submission: 'manual', sprite: 'bubble',
			capabilities: ['events', 'commands', 'messaging', 'persistence'],
			commands: ['/moth <player> <message>', '/moth recall'],
			chat: [['cmd', '/moth Pip Bring the good biscuits.'], ['ok', 'A moth is waiting for sunset.']],
			releases: [
				rel('mothmail', '1.0.1', '2026-11-27', 96400, { targets: WASM, compatibility: STD, notes: 'Moths can find hanging lanterns under bridges.' }),
				rel('mothmail', '1.0.0', '2026-11-10', 95100, { targets: WASM, compatibility: STD, notes: 'First dusk delivery.' }),
			],
		},
		{
			id: 'pulseplum', name: 'Pulseplum', category: 'Gameplay',
			summary: 'Plant a spare heart. The fruit beats faster when its grower is in trouble.',
			about: [
				'Give up one heart at a sapling to grow a pulseplum tree. Its branches keep time with your heartbeat, even across dimensions.',
				'Anyone can pick the fruit. Eating it returns the heart to the grower, not the person who took a bite.',
			],
			publisher: P.thimble, license: 'MIT', submission: 'byo_ci', sprite: 'heart',
			capabilities: ['events', 'persistence', 'world_write'],
			chat: [['info', 'The orchard is beating twice as fast.'], ['ok', 'Pip ate a pulseplum. Your heart grew back.']],
			releases: [rel('pulseplum', '0.9.0', '2026-12-06', 288300, { targets: both, compatibility: NEW, notes: 'Fallen fruit keeps its pulse until sunrise.' })],
		},
		{
			id: 'puddleswap', name: 'Puddle Swap', category: 'Teleport',
			summary: 'Jump into two puddles at the same time to trade places in the rain.',
			about: [
				'Stand in shallow water and use <kbd>/splash Pip</kbd>. Your puddles mirror each other until the rain stops.',
				'<details open><summary>Timing the jump</summary><p>Jump on the third ripple. If only one player jumps, both get wet and nobody moves.</p></details>',
			],
			publisher: P.thimble, license: 'MIT', submission: 'byo_ci', sprite: 'pearl',
			capabilities: ['events', 'commands', 'messaging', 'world_write'],
			commands: ['/splash <player>', '/splash accept', '/splash cancel'],
			chat: [['cmd', '/splash Pip'], ['info', 'Two puddles linked. Jump on the third ripple.']],
			releases: [rel('puddleswap', '1.0.0', '2026-11-30', 301700, { targets: both, compatibility: STD, notes: 'Rain crossings between paired puddles.' })],
		},
		{
			id: 'cloudcustoms', name: 'Cloud Customs', category: 'Gameplay',
			summary: 'Intercept lost luggage from passing clouds and track down its owners.',
			about: [
				'A suitcase lands whenever a cloud crosses the town bell. Inside is a packing list, a curious souvenir and half a return address.',
				'Match the contents to a villager before the next storm. They will stamp your passport and let you keep the souvenir.',
			],
			publisher: P.thimble, license: 'MIT', submission: 'byo_ci', sprite: 'chest',
			capabilities: ['events', 'commands', 'world_write', 'messaging'],
			commands: ['/baggage arrivals'],
			chat: [['gold', 'Unclaimed luggage at the mill.'], ['player', 'Pip', 'Who packed twelve left boots?']],
			releases: [
				rel('cloudcustoms', '0.4.2', '2026-12-09', 356000, { targets: both, compatibility: NEW, notes: 'Suitcases float until customs opens.' }),
				rel('cloudcustoms', '0.4.0', '2026-11-21', 349800, { targets: both, compatibility: NEW, notes: 'Adds eight new passport stamps.' }),
			],
		},
		{
			id: 'hatsenate', name: 'Hat Senate', category: 'Admin',
			summary: 'Elect a mayor by passing a very tall hat around town.',
			about: [
				'Each player who wears the hat can nominate a neighbour. At noon the hat lands on the winner and grants them the town keys.',
				'Choose which permissions come with the hat and how many sunsets a term lasts. The keys expire when the hat comes off.',
			],
			publisher: P.brim, license: 'Apache-2.0', submission: 'byo_ci', sprite: 'crown',
			capabilities: ['commands', 'player_admin', 'sqlite', 'events'],
			commands: ['/brim nominate <player>', '/brim tally'],
			chat: [['cmd', '/brim tally'], ['ok', 'Six votes for Pip. One vote for the hat.']],
			releases: [
				rel('hatsenate', '2.3.0', '2026-12-10', 702300, { targets: both, compatibility: STD, notes: 'Ties now go to the shorter candidate.' }),
				rel('hatsenate', '2.2.1', '2026-11-25', 698000, { targets: both, compatibility: STD, notes: 'Adds a velvet winter hat.' }),
			],
		},
		{
			id: 'stormsocket', name: 'Stormsocket', category: 'Integrations',
			summary: 'Turn a server storm into a light show on your desk.',
			about: [
				'Pair a glass lightning rod with a lamp on your local network. Each strike sends the lamp a colour sampled from the sky.',
				'Copper rods pick up distant storms. Amethyst rods only listen to the chunk directly overhead.',
			],
			publisher: P.nimbus, license: 'MIT', submission: 'manual', sprite: 'plug',
			capabilities: ['events', 'commands', 'net_http', 'sockets'],
			commands: ['/stormsocket pair', '/stormsocket quiet'],
			chat: [['info', 'Lamp paired. Next storm: pale violet.']],
			releases: [rel('stormsocket', '1.4.0', '2026-12-08', 2104000, {
				targets: { 'linux-x64': 'Trusted Native', 'linux-arm64': 'Trusted Native', 'windows-x64': 'Trusted Native', 'macos-arm64': 'Trusted Native' },
				compatibility: NEW, notes: 'Pairs two lamps with opposite sides of the sky.',
			})],
		},
		{
			id: 'snailpress', name: 'Snail Press', category: 'World',
			summary: 'A team of snails prints your world map, one slime trail at a time.',
			about: [
				'Place a lettuce leaf on a cartography table to hire your **first survey snail**. The web map fills in only where a snail has crawled.',
				'![A river surveyed by the night shift](../media/atlas-b.webp)',
				'## Survey routes',
				'- Lay a trail of leaves to steer the crew.\n- Use `/snail edition` to print a dated copy.\n- Leave an empty boat by the water for river crossings.',
			],
			publisher: P.ink, license: 'GPL-3.0', submission: 'byo_ci', sprite: 'map',
			capabilities: ['events', 'commands', 'files', 'persistence', 'sockets'],
			commands: ['/snail edition', '/snail roster'],
			chat: [['cmd', '/snail roster'], ['info', 'Marble: 8 metres surveyed. Dot: lunch.']],
			releases: [rel('snailpress', '0.7.0', '2026-12-11', 5320000, {
				targets: { 'linux-x64': 'Trusted Native', 'linux-arm64': 'Trusted Native', 'windows-x64': 'Trusted Native' },
				compatibility: NEWEST, notes: 'Survey snails can cross rivers by boat.',
			})],
		},
		{
			id: 'hedgejury', name: 'Hedge Jury', category: 'Protection',
			summary: 'Grow a living fence that votes on who can enter your garden.',
			about: [
				'Plant three different shrubs around a gate. Each has a favourite offering and one vote on every visitor.',
				'A simple majority opens the gate. A unanimous vote gives the visitor permission to harvest until sundown.',
			],
			publisher: P.fern, license: 'MIT', submission: 'byo_ci', sprite: 'shovel',
			capabilities: ['events', 'commands', 'persistence', 'virtual'],
			commands: ['/hedge verdict', '/hedge guests'],
			chat: [['info', 'The azalea abstains.'], ['ok', 'The hedge admits you by two votes.']],
			releases: [
				rel('hedgejury', '3.0.1', '2026-12-07', 880200, { targets: both, compatibility: STD, notes: 'A leaf falling no longer resets a verdict.' }),
				rel('hedgejury', '3.0.0', '2026-11-29', 876500, { targets: both, compatibility: STD, notes: 'Shrubs can abstain during winter.' }),
			],
		},
		{
			id: 'whalefall', name: 'Whalefall Skies', category: 'World',
			summary: 'Build on the backs of sleeping sky whales. Every spring they migrate.',
			about: [
				'Each floating island is a whale with a forest on its back. Listen for a low note beneath the soil three nights before the herd moves.',
				'Plant a brass bell on the shore to mark a stop. Calves follow the nearest adult, so two neighbouring villages may arrive together.',
			],
			publisher: P.keel, license: 'MIT', submission: 'byo_ci', sprite: 'island',
			capabilities: ['providers', 'persistence', 'world_write'],
			chat: [['info', 'The eastern herd is turning north.'], ['gold', 'Your village has arrived above the cherry grove.']],
			releases: [rel('whalefall', '1.1.0', '2026-12-04', 1460000, { targets: ALL_SAFE, compatibility: NEWEST, notes: 'Calves now wait for the herd before migrating.' })],
		},
		{
			id: 'moonballot', name: 'Moon Ballot', category: 'Integrations',
			summary: 'Let spectators vote on the shape of tonight’s moon.',
			about: [
				'Your stream poll opens at noon with three hand-cut silhouettes. Votes arrive through a webhook until the first star appears.',
				'If the poll ends in a tie, each half of the moon takes the shape of a different winner.',
			],
			publisher: P.nimbus, license: 'MIT', submission: 'manual', sprite: 'ballot',
			capabilities: ['events', 'commands', 'persistence', 'sockets', 'virtual'],
			commands: ['/moonpoll open', '/moonpoll results'],
			chat: [['gold', 'Tonight’s moon: 52% pear, 48% boot.']],
			releases: [rel('moonballot', '1.0.3', '2026-11-19', 188400, { targets: WASM, compatibility: compat([['26.4', '0.1.0'], ['26.3', '0.1.0']]), notes: 'Adds a second set of silhouettes for tied votes.' })],
		},
		{
			id: 'quartzchoir', name: 'Quartz Choir', category: 'Protection',
			summary: 'Lock a mountain vault with a chord that takes three players to sing.',
			about: [
				'Tune three quartz pillars with note blocks. Each guardian gets one part of a chord, recorded when you seal the vault.',
				'Play the three parts together to reveal the entrance. The doorway turns back to stone when the echo fades.',
			],
			publisher: P.keel, license: 'LGPL-3.0', submission: 'byo_ci', sprite: 'ore',
			capabilities: ['events', 'persistence', 'world_write'],
			chat: [['info', 'Two voices present. Waiting for the high note.']],
			releases: [rel('quartzchoir', '0.5.0', '2026-12-05', 640000, { targets: ALL_SAFE, compatibility: NEW, notes: 'Snow no longer muffles the high note.' })],
		},
		{
			id: 'benchgossip', name: 'Bench Gossip', category: 'Gameplay',
			summary: 'Sit down to hear a secret left by the last person on the bench.',
			about: [
				'Sit beside an empty seat and whisper a rumour. The bench remembers it until a stranger sits down.',
				'Oak benches repeat the exact words. Birch benches swap one noun with a word from a nearby sign.',
			],
			publisher: P.fern, license: 'MIT', submission: 'manual', sprite: 'stairs',
			capabilities: ['events', 'commands', 'persistence', 'virtual'],
			commands: ['/rumour <message>'],
			chat: [['info', 'The bench whispers: The baker is hiding a second moon.']],
			releases: [rel('benchgossip', '1.0.0', '2026-11-14', 64200, { targets: WASM, compatibility: compat([['26.3', '0.1.0']]), notes: 'Oak and birch benches can keep secrets.' })],
		},
		{
			id: 'foldling', name: 'Foldling', category: 'Libraries',
			summary: 'A paper theatre library for tiny moving scenes inside books.',
			about: [
				'Plugins describe a scene as a stack of cutouts. Foldling folds the layers flat when a book closes and pops them back up on the same page.',
				'Each reader gets a separate stage, so turning a page never interrupts another player.',
			],
			publisher: P.crease, license: 'MIT', submission: 'byo_ci', sprite: 'cube',
			capabilities: ['virtual', 'registries'],
			releases: [
				rel('foldling', '1.4.2', '2026-12-03', 522000, { targets: both, compatibility: NEW, notes: 'Paper scenery casts shadows on the next layer.' }),
				rel('foldling', '1.3.0', '2026-11-12', 498000, { targets: both, compatibility: compat([['26.3', '0.1.0']]), notes: 'Adds accordion folds.' }),
			],
		},
	];

	const ports = [
		{
			id: 'frostfolio', name: 'Frostfolio', category: 'Gameplay',
			summary: 'Catch snowflakes in a book and replay the places they fell.',
			about: [
				'Hold an open journal under a snowfall. The first flake on each page unfolds into a miniature of the valley below it.',
				'<figure><img src="../media/ice.webp" alt="Snow-covered islands"><figcaption>Page 12: The north shelf</figcaption></figure>',
				'Trade a page with a friend and the scene plays backwards, all the way up to the cloud.',
			],
			publisher: P.crease, submission: 'byo_ci', sprite: 'lantern',
			capabilities: ['events', 'persistence', 'modded_clients'],
			port: {
				upstream: 'Frostfolio', authors: ['Flakebinder Guild'], maintainers: [P.crease.name],
				license_or_permission: 'CC BY-NC-SA 4.0', status: 'unofficial',
			},
			releases: [
				rel('frostfolio', '2.0.1', '2026-12-09', 1180000, {
					targets: both, notes: 'Shared snow pages now work on NeoForge.',
					compatibility: compat([
						['26.4', '0.1.1', { foldling: '^1.4' }, { mod: 'Frostfolio', mod_version: '2.0.1', loader: 'Fabric', loader_version: '0.20.1', dependencies: { 'Fabric API': '0.169.4+26.4.1' } }],
						['26.4', '0.1.1', { foldling: '^1.4' }, { mod: 'Frostfolio', mod_version: '2.0.1', loader: 'NeoForge', loader_version: '26.4.12', dependencies: {} }],
					]),
				}),
				rel('frostfolio', '2.0.0', '2026-12-06', 960000, {
					targets: WASM, notes: 'First edition of the snow journal.',
					compatibility: compat([['26.4', '0.1.0', { foldling: '^1.4' }, { mod: 'Frostfolio', mod_version: '2.0.0', loader: 'Fabric', loader_version: '0.20.1', dependencies: { 'Fabric API': '0.169.4+26.4.1' } }]]),
				}),
			],
		},
		{
			id: 'brothclock', name: 'Brothclock', category: 'Food',
			summary: 'Simmer a season in a soup pot and serve summer in December.',
			about: [
				'A pot left outside absorbs a little of the current season each day. Seal it with a pastry lid to save the weather for later.',
				'Serving a bowl changes the season around the table. A winter broth will even frost the windows.',
			],
			publisher: P.skillet, submission: 'byo_ci', sprite: 'pot',
			capabilities: ['events', 'world_write', 'persistence', 'registries', 'modded_clients'],
			port: {
				upstream: 'Brothclock', authors: [P.skillet.name], maintainers: [P.skillet.name, 'Mint Ladle'],
				license_or_permission: 'LGPL-3.0', status: 'confirmed_official',
			},
			releases: [rel('brothclock', '4.2.0', '2026-12-10', 3900000, {
				targets: both, notes: 'Pastry lids keep the seasons from mixing in storage.',
				compatibility: compat([
					['26.4', '0.1.1', { foldling: '^1.4' }, { mod: 'Brothclock', mod_version: '4.2.0', loader: 'NeoForge', loader_version: '26.4.12', dependencies: {} }],
					['26.4', '0.1.1', { foldling: '^1.4' }, { mod: 'Brothclock', mod_version: '4.2.0+fabric', loader: 'Fabric', loader_version: '0.18.0', dependencies: { 'Fabric API': '0.131.0' } }],
				]),
			})],
		},
		{
			id: 'sparetuesday', name: 'Spare Tuesday', category: 'Admin',
			summary: 'Slip an extra day into the week for village fairs and crop contests.',
			about: [
				'Hang a second Tuesday on the town calendar. On the extra day, crops grow twice as fast and villagers set up market stalls.',
				'At midnight the date snaps back to Wednesday. Rent, deliveries and other weekly chores only run once.',
			],
			publisher: P.fern, submission: 'manual', sprite: 'sign',
			capabilities: ['commands', 'events', 'persistence', 'world_write'],
			commands: ['/tuesday insert', '/tuesday calendar'],
			port: {
				upstream: 'Spare Tuesday', authors: ['Week Eight Society'], maintainers: [P.fern.name],
				license_or_permission: 'MIT', status: 'unofficial',
			},
			releases: [rel('sparetuesday', '1.1.0', '2026-12-01', 210000, {
				targets: WASM, compatibility: compat([['26.4', '0.1.1'], ['26.3', '0.1.0']]), notes: 'Villagers now pack up their stalls at midnight.',
			})],
		},
		{
			id: 'napline', name: 'Napline Express', category: 'Travel',
			summary: 'Ride a railway that only exists while the conductor is asleep.',
			about: [
				'Put a bed in the station and ring the departure bell. As soon as the conductor falls asleep, a silver line connects every station in their dream.',
				'If the conductor wakes early, the train coasts to the nearest platform before the track disappears.',
			],
			publisher: P.crease, submission: 'byo_ci', sprite: 'cart',
			capabilities: ['events', 'providers', 'virtual'],
			port: {
				upstream: 'Napline Express', authors: ['Doze & Co.'], maintainers: [P.crease.name],
				license_or_permission: 'LGPL-3.0-only', status: 'unofficial',
			},
			releases: [rel('napline', '1.8.2', '2026-12-06', 940000, {
				targets: ALL_SAFE, compatibility: NEWEST, notes: 'Trains coast to a stop when a dream ends early.',
			})],
		},
	];

	// 12x12 pixel sprites. '.' is empty, other letters index the palette.
	const SPRITES = {
		house: {
			p: { a: '#b8432f', b: '#c99a5b', c: '#6b4423', d: '#7fc8f0', e: '#8a2f20' },
			g: ['.....ee.....', '....eaae....', '...eaaaae...', '..eaaaaaae..', '.eaaaaaaaae.', '..bbbbbbbb..', '..bbbbbbbb..', '..bccbbddb..', '..bccbbddb..', '..bccbbbbb..', '..bccbbbbb..', '............'],
		},
		bubble: {
			p: { a: '#2a2f3a', b: '#f2f3f5', c: '#2a2f3a' },
			g: ['............', '.aaaaaaaaaa.', 'abbbbbbbbbba', 'abcbcbcbcbba', 'abbbbbbbbbba', 'abcbcbcbcbba', 'abbbbbbbbbba', '.aaaaaaaaaa.', '..aba.......', '..aa........', '..a.........', '............'],
		},
		heart: {
			p: { a: '#3f6b2a', b: '#6ea43f', c: '#a8d46a', d: '#2b4a1d' },
			g: ['............', '..dd....dd..', '.dbbd..dbbd.', 'dbcbbddbbbbd', 'dbcbbbbbbbbd', 'dbbbbbbbbbad', '.dbbbbbbbad.', '..dbbbbbad..', '...dbbbad...', '....dbad....', '.....dd.....', '............'],
		},
		pearl: {
			p: { a: '#0d3b3b', b: '#1f7a6e', c: '#3fbfa5', d: '#bff3e6' },
			g: ['............', '....aaaa....', '...abbbba...', '..abccccba..', '.abcddcccba.', '.abcdcccbba.', '.abccccbbba.', '.abbccbbbba.', '..abbbbbba..', '...abbbba...', '....aaaa....', '............'],
		},
		chest: {
			p: { a: '#4a2e14', b: '#a86b2d', c: '#c98a44', d: '#d8d8d8', e: '#7a7a7a' },
			g: ['............', '.aaaaaaaaaa.', '.acccccccca.', '.abbbbbbbba.', '.aaaaddaaaa.', '.abbbdebbba.', '.acccccccca.', '.abbbbbbbba.', '.abbbbbbbba.', '.abbbbbbbba.', '.aaaaaaaaaa.', '............'],
		},
		crown: {
			p: { a: '#8a6410', b: '#e2b23a', c: '#f7dc7a', d: '#c0392b', e: '#2e86de' },
			g: ['............', '............', '.a...a...a..', '.ba.aba.ab..', '.bbabcbabb..', '.bbbbbbbbb..', '.bdbbebbdb..', '.bbbbbbbbb..', '.aaaaaaaaa..', '............', '............', '............'],
		},
		plug: {
			p: { a: '#3b3f8f', b: '#5865f2', c: '#c9ccff', d: '#22254f' },
			g: ['............', '..d......d..', '..d......d..', '.aaaaaaaaaa.', '.abbbbbbbba.', '.abccbbccba.', '.abccbbccba.', '.abbbbbbbba.', '..abbbbbba..', '...aabbaa...', '.....dd.....', '.....dd.....'],
		},
		map: {
			p: { a: '#8a6a3a', b: '#e8d5a8', c: '#5c9e4a', d: '#4a7fc0', e: '#c0392b' },
			g: ['............', '.aaaaaaaaaa.', '.abbbbdddba.', '.abccbbddba.', '.acccbbbdba.', '.abccbebbba.', '.abbbbbbcca.', '.addbbbbcca.', '.adddbbccca.', '.abbbbbbbba.', '.aaaaaaaaaa.', '............'],
		},
		shovel: {
			p: { a: '#8a6410', b: '#f2c94c', c: '#6b4423', d: '#4a2e14' },
			g: ['........aab.', '.......abbb.', '......abbba.', '.......dbaa.', '......dc....', '.....dc.....', '....dc......', '...dc.......', '..dc........', '.dc.........', '.d..........', '............'],
		},
		island: {
			p: { a: '#5c9e4a', b: '#8a5a2b', c: '#6b4423', d: '#7a7a7a', e: '#3f7a32' },
			g: ['............', '.....e......', '....eee.....', '.....b......', '..aaaaaaaa..', '.aaaaaaaaaa.', '.bbbbbbbbbb.', '..bcbbbbcb..', '...bdbbdb...', '....bbbb....', '.....bb.....', '......b.....'],
		},
		ballot: {
			p: { a: '#2a2f3a', b: '#f2f3f5', c: '#27ae60' },
			g: ['............', '..aaaaaaaa..', '..abbbbbba..', '..abbbbbca..', '..abbbbcba..', '..acbbcbba..', '..abcbcbba..', '..abbcbbba..', '..abbbbbba..', '..aaaaaaaa..', 'aaaaaaaaaaaa', 'a..........a'],
		},
		ore: {
			p: { a: '#6e6e6e', b: '#8c8c8c', c: '#4fd1c5', d: '#1c8a80' },
			g: ['bbbbbbbbbbbb', 'babbbabbbbab', 'bbbccbbbbbbb', 'bbcddcbbabbb', 'bbbccbbbbbbb', 'bbbbbbbccbbb', 'babbbbcddcbb', 'bbbbbbbccbab', 'bbccbbbbbbbb', 'bcddcbbbabbb', 'bbccbbbbbbbb', 'bbbbbabbbbbb'],
		},
		stairs: {
			p: { a: '#a86b2d', b: '#c98a44', c: '#6b4423' },
			g: ['............', '............', '......bbbbbb', '......aaaaaa', '......aaaaaa', '......cccccc', 'bbbbbbaaaaaa', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa', 'cccccccccccc', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa'],
		},
		cube: {
			p: { a: '#5b4fc4', b: '#8b7ff0', c: '#c3bbff', d: '#3a2f8f' },
			g: ['............', '.....cc.....', '...ccccc....', '.cccccccccc.', '.bccccccccd.', '.bbbccccddd.', '.bbbbbdddd..', '.bbbbbdddd..', '.bbbbbdddd..', '..bbbbddd...', '....bbdd....', '............'],
		},
		lantern: {
			p: { a: '#3a3a44', b: '#5a5a66', c: '#ffcf5a', d: '#ff9b2f' },
			g: ['.....aa.....', '.....a......', '....aaaa....', '...abbbba...', '...acccca...', '...acddca...', '...acddca...', '...acccca...', '...abbbba...', '....aaaa....', '............', '............'],
		},
		pot: {
			p: { a: '#3a3a44', b: '#6c6c7a', c: '#b4512b', d: '#e9e3d6' },
			g: ['............', '..d..d..d...', '...d..d..d..', '............', 'a.aaaaaaaa.a', 'aabbbbbbbbaa', '..bccccccb..', '..bbbbbbbb..', '..bbbbbbbb..', '..bbbbbbbb..', '...bbbbbb...', '............'],
		},
		sign: {
			p: { a: '#6b4423', b: '#c99a5b', c: '#4a2e14' },
			g: ['............', '.bbbbbbbb...', '.bccbccbbb..', '.bbbbbbbbbb.', '.bbbbbbbbb..', '.bbbbbbbb...', '.....a......', '.....a......', '.....a......', '.....a......', '....aaa.....', '............'],
		},
		cart: {
			p: { a: '#4a4a52', b: '#7a7a86', c: '#2a2a30', d: '#b8432f' },
			g: ['............', '............', '............', 'a.........a.', 'abbbbbbbbba.', 'abbbbbbbbba.', 'abdbbbbbdba.', 'aaaaaaaaaaa.', '.cc.....cc..', '.cc.....cc..', '............', 'aaaaaaaaaaaa'],
		},
	};

	// mono draws the sprite in one ink, each colour's lightness as a 2x2 dither: dark cells solid,
	// middle ones half, light ones a quarter, near-white ones left out.
	function lum(hex) {
		const n = parseInt(hex.slice(1), 16);
		const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
		return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
	}
	function spriteSVG(name, size, mono, className = 'sprite') {
		const s = SPRITES[name];
		if (!s) return '';
		let rects = '';
		const k = mono ? 2 : 1;
		s.g.forEach((row, y) => {
			for (let x = 0; x < row.length; x++) {
				const ch = row[x];
				if (ch === '.') continue;
				if (!mono) {
					rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${s.p[ch]}"/>`;
					continue;
				}
				const l = lum(s.p[ch]);
				const on = l < 0.3 ? [1, 1, 1, 1] : l < 0.5 ? [1, 0, 0, 1] : l < 0.78 ? [1, 0, 0, 0] : [0, 0, 0, 0];
				on.forEach((v, i) => {
					if (v) rects += `<rect x="${x * 2 + (i % 2)}" y="${y * 2 + (i >> 1)}" width="1" height="1" fill="currentColor"/>`;
				});
			}
		});
		return `<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 ${12 * k} ${12 * k}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
	}

	// Helpers every prototype uses.
	function latest(p) {
		return p.releases[0];
	}
	function badgesOf(r) {
		const set = new Set(Object.values(r.targets));
		return ['Trusted Native', 'Safe Native Calx', 'WASM Sandboxed'].filter((b) => set.has(b));
	}
	function nativeBadge(r) {
		return badgesOf(r).find((b) => b !== 'WASM Sandboxed') || null;
	}
	function mcVersions(r) {
		return [...new Set(r.compatibility.map((c) => c.mc_version))];
	}
	function calciteVersions(r) {
		return [...new Set(r.compatibility.map((c) => c.server.calcite_version))];
	}
	// What a server runs: its MC version, Calcite version and platform.
	function fit(p, server) {
		const r = latest(p);
		const rows = r.compatibility.filter((c) => c.mc_version === server.mc && c.server.calcite_version === server.calcite);
		const target = r.targets[server.platform] ? server.platform : r.targets['plugin.wasm'] ? 'plugin.wasm' : null;
		const why = [];
		if (!rows.length) why.push(`No build for Minecraft ${server.mc} on Calcite ${server.calcite}`);
		if (!target) why.push(`No ${TARGETS.find((t) => t.key === server.platform).label} or WASM build`);
		return { ok: rows.length > 0 && !!target, rows, target, badge: target ? r.targets[target] : null, why };
	}
	function size(n) {
		return n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.round(n / 1e3) + ' KB';
	}
	function date(d) {
		const [y, m, day] = d.split('-').map(Number);
		return new Date(Date.UTC(y, m - 1, day)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
	}
	function nameOf(id) {
		const p = plugins.find((x) => x.id === id) || ports.find((x) => x.id === id);
		return p ? p.name : id;
	}
	function esc(s) {
		return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
	}

	// Theme from ?theme=light|dark, else the system's.
	const q = new URLSearchParams(location.search).get('theme');
	if (q === 'light' || q === 'dark') document.documentElement.dataset.theme = q;

	window.STORE = { plugins, ports, MC, CALCITE, TARGETS, BADGES, CAPS, CATEGORIES, SPRITES, spriteSVG, latest, badgesOf, nativeBadge, mcVersions, calciteVersions, fit, size, date, nameOf, esc, today: '2026-12-14' };
})();
