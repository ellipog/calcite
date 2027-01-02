import type { Dashboard, Difficulty, GameMode, WorldType } from '@/lib/setup/settings';

export interface ClientDict {
	profileLanding: {
		title: string;
		ticks: string;
		drop: string;
		release: string;
		choose: string;
		sample: string;
		privacy: string;
		commands: string;
		start: string;
		stop: string;
		share: string;
		spikes: string;
		stats: string;
		replay: string;
		loading: string;
		closed: string;
		unavailable: string;
		local: string;
	};
	profilePlugins: {
		plugin: string;
		time: string;
		share: string;
		handler: string;
		total: string;
		calls: string;
		selfTime: string;
		longestCall: string;
		budgetHits: string;
		faults: string;
	};
	profileXray: {
		tab: string;
		off: string;
		layers: string;
		offValue: string;
		tickThread: string;
		longest: string;
		rayThreads: string;
		chunkWriters: string;
		perTick: string;
		note: string;
		part: string;
		time: string;
		aTick: string;
		ticks: string;
		longestCol: string;
		whatItDid: string;
		count: string;
		memory: string;
		now: string;
		heldBy: string;
		nowCol: string;
		most: string;
		spike: string;
		counts: Record<'chunks_hidden' | 'blocks_hidden' | 'decoys' | 'watch_steps' | 'watch_lines' | 'watch_budget_cuts' | 'reach_walks' | 'blocks_shown' | 'blocks_hidden_again' | 'section_reveals' | 'changes_resent_late' | 'restates' | 'restates_capped', string>;
		memoryRows: Record<'watch' | 'reach' | 'terrain' | 'reveal' | 'kept' | 'seen', string>;
		parts: Record<'rays' | 'sight' | 'far' | 'keep' | 'block_changes' | 'repair' | 'watch' | 'reach' | 'writer' | 'decoys', string>;
	};
	tools: {
		plan: string; radius: string; estimate: string;
		search: string; tests: string; differences: string; empty: string; coverage: string; more: string; reset: string;
		scenarioNotes: string; scenarioSteps: string; scenarioLoading: string; scenarioError: string; scenarioSource: string;
		run: string;
		options: string; review: string; appearance: string; eula: string;
		findDocs: string; noDocs: string;
		sdk: string; simulation: string; permission: string; denied: string; full: string; saved: string; source: string;
	};
	nav: {
		docs: string;
		benchmarks: string;
		plugins: string;
		profiler: string;
		download: string;
		homeAria: string;
		siteAria: string;
		menu: string;
		close: string;
		language: string;
		chooseLanguage: string;
		suggestedLanguage: string;
		darkTheme: string;
	};
	code: {
		copy: string;
		copied: string;
		copiedLinesOne: string;
		copiedLinesMany: string;
		copyFailed: string;
	};
	flyover: {
		label: string;
		chunks: string;
		shuffle: string;
		pause: string;
		resume: string;
	};
	ground: {
		label: string;
		holdToMine: string;
		minedOne: string;
		minedMany: string;
	};
	genSteps: {
		all: string;
		details: [string, string, string, string, string, string, string];
		label: string;
		cases: string;
	};
	docsNav: {
		overview: string;
		docsAria: string;
		docsPrefix: string;
	};
	pageNav: {
		onThisPage: string;
	};
	lostChunk: {
		label: string;
		generated: string;
		notGenerated: string;
		chunkPrefix: string;
		logNeverGenerated: string;
		logDone: string;
		logStillNoPage: string;
		srSummary: string;
		intro: string;
		seed: string;
		chunk: string;
		fromOrigin: string;
		blocks: string;
		generateAgain: string;
		goElsewhere: string;
		steps: [string, string, string, string, string, string, string];
	};
	notFound: {
		kicker: string;
		heading: string;
		body: string;
		home: string;
		docs: string;
	};
	benchCharts: {
		onAverage: string;
		intoFlight: string;
		ofView: string;
		flightLabel: string;
		threadsOne: string;
		threadsMany: string;
		threadsAxis: string;
		now: string;
		chunksPerSec: string;
		atCommit: string;
		asFast: string;
		threadsChartLabel: string;
		atMost: string;
		ofCpu: string;
		secondsOfCpu: string;
		calciteAsFast: string;
		vanilla: string;
		lightRuns: Record<string, string>;
		threadsLabel: string;
		nextFastest: string;
		higherIsBetter: string;
	};
	downloads: {
		thisMachine: string;
		minecraft: string;
		lastUpdated: string;
		updateDateUnknown: string;
		maintenanceOnly: string;
		noLongerSupported: string;
		maintenanceVersionNote: string;
		unsupportedVersionNote: string;
		system: string;
		architecture: string;
		appleSilicon: string;
		downloadFor: string;
		build: string;
		nightly: string;
		nightlyNote: string;
		stable: string;
		stableNote: string;
		publishedNextNightly: string;
		availabilityUnknown: string;
		macosQuarantineBefore: string;
		macosQuarantineAfter: string;
		oneCommand: string;
		oneCommandNote: string;
		howToStart: string;
		allBuilds: string;
		colSystem: string;
		colArch: string;
		colArchive: string;
		colSize: string;
		colSha: string;
		nextNightlyTag: string;
		copy: string;
		copiedSha: string;
		copyFailed: string;
		reqWin64: string;
		reqWinArm: string;
		reqMac: string;
		reqLinuxGlibc: string;
		reqLinuxNoGlibc: string;
		cpuStandard: string;
		cpuLegacy: string;
		legacyUnavailable: string;
		legacyUnavailableTag: string;
		recentBuilds: string;
		releaseNotes: string;
		compareDiff: string;
		commitsOne: string;
		commitsMany: string;
		catPerf: string;
		catFeature: string;
		catFix: string;
		catOther: string;
		showMore: string;
		showLess: string;
	};
	setup: {
		startFrom: string;
		changed: string;
		presets: Record<string, { name: string; about: string }>;
		groups: {
			server: string;
			game: string;
			world: string;
			access: string;
			running: string;
			download: string;
		};
		server: {
			name: string;
			nameHint: string;
			port: string;
			portHint: string;
			motdLine: string;
			motdPlaceholder2: string;
			motdHint: string;
			coloursAndFormats: string;
			coloursHelp: string;
			colours: Record<string, string>;
			formats: Record<string, string>;
		};
		icon: {
			label: string;
			alt: string;
			scaledText: string;
			dropText: string;
			change: string;
			choose: string;
			remove: string;
			notSquare: string;
			fitFill: string;
			fitFit: string;
			fitFillHelp: string;
			fitFitHelp: string;
			notAnImage: string;
			browserCantRead: string;
		};
		game: {
			mode: string;
			modes: Record<GameMode, string>;
			difficulty: string;
			difficulties: Record<Difficulty, string>;
			hardcoreAlways: string;
			hardcore: string;
			forceGamemode: string;
			allowFlight: string;
			maxPlayers: string;
			spawnProtection: string;
			off: string;
			blockOne: string;
			blockMany: string;
		};
		world: {
			type: string;
			worlds: Record<WorldType, string>;
			seed: string;
			seedPlaceholder: string;
			pickOne: string;
			folder: string;
			folderHint: string;
			structures: string;
			viewDistance: string;
			simulationDistance: string;
			chunks: string;
		};
		access: {
			whitelist: string;
			onlineMode: string;
			helpOnline: string;
			helpOffline: string;
			addPlayer: string;
			playerPlaceholder: string;
			add: string;
			alreadyListed: string;
			offlineUuid: string;
			invalidName: string;
			lookingUp: string;
			lookupFailed: string;
			lookupNoAccount: string;
			lookupRateLimit: string;
			lookupStatus: string;
			playerMissing: string;
			playerFailed: string;
			playerLooking: string;
			op: string;
			remove: string;
		};
		running: {
			pauseWhenEmpty: string;
			never: string;
			seconds: string;
			loginThrottle: string;
			loginThrottleHint: string;
			dashboard: string;
			dashboards: Record<Dashboard, string>;
			dashboardHelp: string;
		};
		preview: {
			inServerList: string;
			serverListAria: string;
			defaultServerName: string;
			configured: string;
			beforeYouStart: string;
			warnOnlineOff: string;
			warnWhitelistEmpty: string;
			warnMissingOne: string;
			warnMissingMany: string;
			copyLink: string;
			copyLinkToast: string;
			copyLinkNoIconToast: string;
			justFiles: string;
			howToStart: string;
			theFiles: string;
			notWrittenWhitelist: string;
			notWrittenOps: string;
			notWrittenCalcite: string;
		};
		job: {
			fetching: string;
			fetchingProgress: string;
			addingOne: string;
			addingMany: string;
			saved: string;
			savedToast: string;
			failedTitle: string;
			failedBody: string;
			fetchError: string;
		};
	};
}

export const CLIENT_EN: ClientDict = {
	profileLanding: {
		title: 'Profile',
		ticks: '{n} ticks',
		drop: 'Drop a profile',
		release: 'Let go to open it',
		choose: 'Choose file',
		sample: 'Load sample profile',
		privacy: 'Read in your browser. Nothing is uploaded until you share it.',
		commands: 'Commands',
		start: 'Records tick phases, entities, block entities, chunks, functions and plugins.',
		stop: 'Saves the profile and posts a private link, deleted when its tab closes.',
		share: 'Posts a link that lasts 24 hours instead.',
		spikes: 'Lists recent lag spikes from the flight recorder.',
		stats: 'Live TPS, MSPT percentiles, CPU, RAM and world counts.',
		replay: 'Profiles a replay, for an exact A/B diff.',
		loading: 'Loading profile',
		closed: 'Private profile deleted',
		unavailable: 'Profile unavailable',
		local: 'Open a local profile',
	},
	profilePlugins: {
		plugin: 'Plugin',
		time: 'Plugin time in ticks',
		share: 'Share of tick work',
		handler: 'Handler',
		total: 'Total',
		calls: 'Calls',
		selfTime: 'Self time',
		longestCall: 'Longest call',
		budgetHits: 'Budget hits',
		faults: 'Faults',
	},
	profileXray: {
		tab: 'Hide ores',
		off: 'Hide ores was off in this profile.',
		layers: 'Layers',
		offValue: 'off',
		tickThread: 'Tick thread',
		longest: 'Longest in a tick',
		rayThreads: 'Ray threads',
		chunkWriters: 'Chunk writers',
		perTick: '{ms} a tick',
		note: 'Only time on the tick thread can slow ticks. Ray threads and chunk writers run beside them.',
		part: 'Part',
		time: 'Time',
		aTick: 'A tick',
		ticks: 'Ticks',
		longestCol: 'Longest',
		whatItDid: 'What it did',
		count: 'Count',
		memory: 'Memory',
		now: 'now {size}',
		heldBy: 'Held by',
		nowCol: 'Now',
		most: 'Most since start',
		spike: 'hide-ores',
		counts: {
			chunks_hidden: 'Chunks sent hiding blocks',
			blocks_hidden: 'Blocks sent as another',
			decoys: 'Fake ores sent',
			watch_steps: 'Line of sight steps',
			watch_lines: 'Lines tried',
			watch_budget_cuts: 'Steps cut by the budget',
			reach_walks: 'Reach walks',
			blocks_shown: 'Blocks shown as players came to see them',
			blocks_hidden_again: 'Blocks hidden again',
			section_reveals: 'Sections shown at once',
			changes_resent_late: 'Changes shown a tick late',
			restates: 'Answers to clients asking after hidden blocks',
			restates_capped: 'Asks left unanswered past the cap',
		},
		memoryRows: {
			watch: 'Line of sight watches',
			reach: 'Reaches',
			terrain: 'Ray terrain',
			reveal: 'Reveal caches',
			kept: 'Kept chunk packets',
			seen: 'Blocks shown, kept',
		},
		parts: {
			rays: 'Rays handed back and told what changed',
			sight: 'Hidden blocks shown as players come to see them',
			far: 'Far sections shown',
			keep: 'Reveal packets kept',
			block_changes: 'Rays told of block changes',
			repair: 'Blocks uncovered and fakes ended',
			watch: 'Line of sight: watches',
			reach: 'Line of sight: reaches',
			writer: 'Chunk packets: blocks hidden',
			decoys: 'Chunk packets: fake ores',
		},
	},
	tools: {
		plan: 'Pregeneration time', radius: 'Square radius in blocks', estimate: 'Estimates use the selected benchmark rates. Disk speed, terrain and online players can change the result.',
		search: 'Search for redstone, proxies, locate…', tests: 'Test scenarios', differences: 'Differences', empty: 'No matches. This does not mean the feature is unsupported.',
		coverage: 'Each scenario runs the same inputs against vanilla and Calcite in the oracle rig, comparing packets and saved state.', more: 'Show more', reset: 'Reset',
		scenarioNotes: 'Rig notes', scenarioSteps: 'Steps', scenarioLoading: 'Loading scenario…',
		scenarioError: 'Could not load this scenario.', scenarioSource: 'Source on GitHub',
		run: 'Run',
		findDocs: 'Search docs', noDocs: 'No matching pages or sections.',
		options: 'Settings', review: 'Review', appearance: 'Server message and icon',
		eula: 'The first start needs you to agree to Minecraft’s EULA. On Windows, start.cmd asks. Elsewhere it stops: set eula=true in eula.txt and start Calcite again.',
		sdk: 'Calx SDK', simulation: 'Try the SDK test for /sethome. This browser simulation saves up to three names for Alex.',
		permission: 'Allow Alex to set homes', denied: 'Alex cannot use /sethome.', full: 'You already have 3 homes.', saved: 'Home {name} set.', source: 'SDK test source',
	},
	nav: {
		docs: 'Docs',
		benchmarks: 'Benchmarks',
		plugins: 'Plugins',
		profiler: 'Profiler',
		download: 'Download',
		homeAria: 'calcite, home',
		siteAria: 'Site',
		menu: 'menu',
		close: 'close',
		language: 'Language',
		chooseLanguage: 'Choose language',
		suggestedLanguage: 'Suggested',
		darkTheme: 'Dark theme',
	},
	code: {
		copy: 'copy',
		copied: 'copied',
		copiedLinesOne: 'Copied {n} line',
		copiedLinesMany: 'Copied {n} lines',
		copyFailed: 'Couldn’t copy: the browser said no',
	},
	flyover: {
		label: 'An interactive flight over a simulated block world',
		chunks: '{n} chunks',
		shuffle: 'New terrain',
		pause: 'Pause',
		resume: 'Resume',
	},
	ground: {
		label: 'The ground under the page: grass and trees, dirt, stone, deepslate and bedrock, with caves and ores. Hold the pointer on a block to mine it.',
		holdToMine: 'hold on a block to mine it',
		minedOne: '{n} block mined',
		minedMany: '{n} blocks mined',
	},
	genSteps: {
		all: 'All stages',
		details: [
			'The seed determines where structures such as villages can start.',
			'Temperature, humidity and other climate values determine the biome at each location.',
			'Noise functions shape the terrain, separating solid rock from air and water.',
			'Surface rules cover exposed rock with grass, sand or other blocks for the biome.',
			'Carvers cut tunnels and ravines through the rock.',
			'Features add ore veins underground and vegetation on the surface.',
			'Skylight and light from blocks spread through the finished terrain.',
		],
		label: "A strip of a world, each chunk a step further through vanilla's generation than the one before: structure starts, biomes, noise, surface, carvers, features and light",
		cases: '{n} cases',
	},
	docsNav: {
		overview: 'Overview',
		docsAria: 'Docs',
		docsPrefix: 'Docs',
	},
	pageNav: {
		onThisPage: 'On this page',
	},
	lostChunk: {
		label: 'A strip of a world with one chunk missing, where this page would be. The server generates it step by step, and the structure it builds there spells 404 in bricks.',
		generated: 'generated',
		notGenerated: 'not generated',
		chunkPrefix: 'chunk {at}',
		logNeverGenerated: 'chunk {at} has never been generated; generating it',
		logDone: 'done',
		logStillNoPage: "chunk {at} generated. There's still no page at {path}.",
		srSummary: 'The server looked for this address, found nothing, and generated a chunk of world in its place. It spells 404.',
		intro: 'Each address has a world of its own, from a hash of it, and a chunk in that world. This one is here:',
		seed: 'seed',
		chunk: 'chunk',
		fromOrigin: 'from 0, 0',
		blocks: '{n} blocks',
		generateAgain: 'generate it again',
		goElsewhere: 'go somewhere else',
		steps: ['structure starts', 'biomes', 'noise', 'surface', 'carvers', 'features', 'light'],
	},
	notFound: {
		kicker: '404 · not found',
		heading: 'Nothing was generated here',
		body: "There's no page at this address. It may have moved, or the link may be wrong. The server is generating the chunk it would be in anyway.",
		home: 'Home',
		docs: 'The docs',
	},
	benchCharts: {
		onAverage: 'on average',
		intoFlight: '{t} s into the flight at {speed}×',
		ofView: '{p}% of the view',
		flightLabel: "Line chart: the share of its view Mojang's client had, flying at {speed} times vanilla's speed",
		threadsOne: '{n} thread',
		threadsMany: '{n} threads',
		threadsAxis: '32 threads',
		now: 'now',
		chunksPerSec: '{v} chunks a second',
		atCommit: 'at {commit}',
		asFast: '{x}× as fast',
		threadsChartLabel: 'Line chart: chunks a second by worldgen threads, Calcite beside the other servers',
		atMost: '{v} MiB at most',
		ofCpu: '{v} s of CPU',
		secondsOfCpu: '{v} seconds of CPU',
		calciteAsFast: 'Calcite {x}× as fast',
		vanilla: 'Vanilla',
		lightRuns: {},
		threadsLabel: 'Threads',
		nextFastest: 'Calcite {x}× the next fastest',
		higherIsBetter: 'chunks a second · higher is better',
	},
	downloads: {
		thisMachine: 'this machine',
		minecraft: 'Minecraft',
		lastUpdated: 'Last updated {date}',
		updateDateUnknown: 'Update date unknown',
		maintenanceOnly: 'Bugfixes only',
		noLongerSupported: 'No longer supported',
		maintenanceVersionNote: 'This version only gets bug fixes. Newer versions are faster.',
		unsupportedVersionNote: 'This version no longer gets updates. Newer versions are faster.',
		system: 'System',
		architecture: 'Architecture',
		appleSilicon: 'Apple Silicon',
		downloadFor: 'Download for {label}',
		build: 'Build',
		nightly: 'Nightly',
		nightlyNote: 'Comes out every day, with everything new.',
		stable: 'Stable {version}',
		stableNote: 'Comes out about once a week, after a time with only fixes.',
		publishedNextNightly: 'Published with the next nightly build.',
		availabilityUnknown: 'Could not verify download availability.',
		macosQuarantineBefore: 'Signed ad hoc: clear quarantine with ',
		macosQuarantineAfter: ' if downloaded in a browser.',
		oneCommand: 'Install it with one command',
		oneCommandNote: 'It checks the download, asks a few questions and sets the server up.',
		howToStart: 'How to start it',
		allBuilds: 'All builds',
		colSystem: 'System',
		colArch: 'Arch',
		colArchive: 'Archive',
		colSize: 'Size',
		colSha: 'SHA-256',
		nextNightlyTag: '(next nightly)',
		copy: 'copy',
		copiedSha: 'Copied SHA-256 for {file}',
		copyFailed: 'Couldn’t copy: the browser said no',
		reqWin64: 'Windows 10 or 11, on x86-64.',
		reqWinArm: 'Windows 11, on ARM64.',
		reqMac: 'macOS 14 or later, on Apple Silicon.',
		reqLinuxGlibc: 'Linux on {arch}, with glibc {glibc} or later, libcurl and CA certificates.',
		reqLinuxNoGlibc: 'Linux on {arch}, with libcurl and CA certificates.',
		cpuStandard: 'Standard build: needs AVX2 (x86-64-v3). For an older processor, pick the Legacy build.',
		cpuLegacy: 'Legacy build: for processors without AVX2 (x86-64-v2). Updates stay on Legacy builds.',
		legacyUnavailable: 'No Legacy build was published for this release.',
		legacyUnavailableTag: '(not in this release)',
		recentBuilds: 'Recent builds',
		releaseNotes: 'GitHub release',
		compareDiff: 'diff',
		commitsOne: '{n} commit',
		commitsMany: '{n} commits',
		catPerf: 'Performance',
		catFeature: 'Features',
		catFix: 'Fixes',
		catOther: 'Tests, tooling & docs ({n})',
		showMore: 'Show all {n} changes',
		showLess: 'Show less',
	},
	setup: {
		startFrom: 'Preset',
		changed: '{name}, changed',
		presets: {
			vanilla: { name: 'Vanilla', about: "Calcite's defaults: survival on easy, 20 players, whitelist off." },
			friends: { name: 'Friends', about: 'Survival on normal for a few people you know. Whitelist on, and no spawn protection to argue over.' },
			creative: { name: 'Creative', about: 'A flat, peaceful world to build in. Everyone joins in creative and can fly.' },
			hardcore: { name: 'Hardcore', about: 'One life each, on hard. Whitelist on.' },
			public: { name: 'Public', about: 'Open to anyone with an account. 50 players, a shorter view, spawn protected and logins throttled.' },
			test: { name: 'Flat test', about: 'A flat creative world for trying things on your own machine: offline, no whitelist, never paused, with the dashboard on.' },
		},
		groups: {
			server: 'The server',
			game: 'The game',
			world: 'The world',
			access: 'Whitelist and ops',
			running: 'Running it',
			download: 'Download',
		},
		server: {
			name: 'Name',
			nameHint: 'It unpacks to {folder}/',
			port: 'Port',
			portHint: '25565 needs no port in the address',
			motdLine: 'MOTD, line {n}',
			motdPlaceholder2: 'a second line, if you like',
			motdHint: '{n} letters: about 45 fit',
			coloursAndFormats: 'Colours and formats',
			coloursHelp: 'An & and a code changes what follows. Press one to add it to the line you were last in. A colour ends any format before it, and &r ends both.',
			colours: {
				'0': 'black',
				'1': 'dark blue',
				'2': 'dark green',
				'3': 'dark aqua',
				'4': 'dark red',
				'5': 'dark purple',
				'6': 'gold',
				'7': 'grey',
				'8': 'dark grey',
				'9': 'blue',
				a: 'green',
				b: 'aqua',
				c: 'red',
				d: 'light purple',
				e: 'yellow',
				f: 'white',
			},
			formats: { l: 'bold', o: 'italic', n: 'underline', m: 'strikethrough', k: 'obfuscated', r: 'reset' },
		},
		icon: {
			label: 'Icon',
			alt: "The server's icon",
			scaledText: 'Scaled to 64 × 64 for you, as server-icon.png.',
			dropText: 'Drop any image here, or choose one. It’s scaled to the 64 × 64 the server list wants for you.',
			change: 'change',
			choose: 'choose an image',
			remove: 'remove',
			notSquare: 'Not square?',
			fitFill: 'fill',
			fitFit: 'fit',
			fitFillHelp: 'Fill: the middle square of it, edge to edge.',
			fitFitHelp: 'Fit: all of it, with clear space beside it.',
			notAnImage: 'That isn’t an image',
			browserCantRead: 'The browser couldn’t read that image',
		},
		game: {
			mode: 'Game mode',
			modes: { survival: 'survival', creative: 'creative', adventure: 'adventure', spectator: 'spectator' },
			difficulty: 'Difficulty',
			difficulties: { peaceful: 'peaceful', easy: 'easy', normal: 'normal', hard: 'hard' },
			hardcoreAlways: 'as hardcore always is',
			hardcore: 'Hardcore: one life',
			forceGamemode: 'Everyone joins in {mode}',
			allowFlight: 'Allow flight',
			maxPlayers: 'Players at once',
			spawnProtection: 'Spawn protection',
			off: 'off',
			blockOne: '{n} block',
			blockMany: '{n} blocks',
		},
		world: {
			type: 'Type',
			worlds: { 'minecraft:normal': 'Normal', 'minecraft:flat': 'Flat', 'minecraft:large_biomes': 'Large biomes', 'minecraft:amplified': 'Amplified' },
			seed: 'Seed',
			seedPlaceholder: 'random',
			pickOne: 'pick one',
			folder: 'Folder',
			folderHint: 'Where the world is saved, in the server’s folder',
			structures: 'Villages, temples and other structures',
			viewDistance: 'View distance',
			simulationDistance: 'Simulation distance',
			chunks: 'chunks',
		},
		access: {
			whitelist: 'Whitelist: only the players below can join',
			onlineMode: 'Check accounts with Mojang',
			helpOnline: 'Names are checked with Mojang as you type. Operators can run every command.',
			helpOffline: 'Anyone can use an operator’s name when account checks are off.',
			addPlayer: 'Add a player',
			playerPlaceholder: 'their Minecraft name',
			add: 'add',
			alreadyListed: '{q} is listed already.',
			offlineUuid: 'Offline UUID {uuid}',
			invalidName: 'A name is 1 to 16 letters, digits or _.',
			lookingUp: 'Looking up {name}…',
			lookupFailed: 'The lookup didn’t answer.',
			lookupNoAccount: 'No account has that name.',
			lookupRateLimit: 'Mojang asked us to slow down. Try again in a minute.',
			lookupStatus: 'The lookup said {status}.',
			playerMissing: 'No account has this name, so it’s left out',
			playerFailed: 'Couldn’t be looked up, so it’s left out',
			playerLooking: 'looking up…',
			op: 'op',
			remove: 'remove',
		},
		running: {
			pauseWhenEmpty: 'Pause when empty after',
			never: 'never',
			seconds: '{n} s',
			loginThrottle: 'Login throttle',
			loginThrottleHint: 'Milliseconds between logins from one address. 4000 suits a public server',
			dashboard: 'Console dashboard',
			dashboards: { off: 'off', bottom: 'bottom', top: 'top' },
			dashboardHelp: 'A bar pinned to the terminal with TPS, MSPT, players, memory, CPU, chunks and uptime, with commands typed beside it. Only on a terminal, never in a log or a hosting panel.',
		},
		preview: {
			inServerList: 'In the server list',
			serverListAria: 'How the server list will show it',
			defaultServerName: 'Minecraft Server',
			configured: 'Download configured server for {label}',
			beforeYouStart: 'Before you start it',
			warnOnlineOff: 'Online mode is off: anyone can join under any name, an op’s included. Keep the server to your own machine, or a network you trust.',
			warnWhitelistEmpty: 'The whitelist is on and nobody is on it, so nobody can join yet. Add yourself under Whitelist and ops, or turn the whitelist off.',
			warnMissingOne: 'No account has the name {names}, so it’s left out.',
			warnMissingMany: 'No account has the name {names}, so they’re left out.',
			copyLink: 'Copy a link to this setup',
			copyLinkToast: 'Copied a link to this setup',
			copyLinkNoIconToast: 'Copied a link to this setup, without the icon',
			justFiles: 'Download settings only',
			howToStart: 'How to start it',
			theFiles: 'The files',
			notWrittenWhitelist: 'Not written: nobody is listed.',
			notWrittenOps: 'Not written: nobody is an op.',
			notWrittenCalcite: 'Not written: Calcite’s own settings are all at their defaults, and it writes them on its first start.',
		},
		job: {
			fetching: 'Fetching Calcite',
			fetchingProgress: 'Fetching Calcite · {got} of {total}',
			addingOne: 'Adding {n} file',
			addingMany: 'Adding {n} files',
			saved: 'saved',
			savedToast: 'Saved {name}',
			failedTitle: 'It didn’t work',
			failedBody: 'The download stopped: {error}. The files alone still work, beside a plain download.',
			fetchError: 'Calcite couldn’t be fetched ({status})',
		},
	},
};

/** Replace `{key}` placeholders in a dictionary template. */
export function t(template: string, vars?: Record<string, string | number>): string {
	if (!vars) return template;
	return template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}
