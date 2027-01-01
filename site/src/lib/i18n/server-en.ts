export interface ServerDict {
	site: {
		title: string;
		description: string;
		/** The catch phrase, which the home page's link preview shows under the name. */
		phrase: string;
		lead: string;
		suffix: string;
		notMojang: string;
		skipToPage: string;
		softwareSubCategory: string;
		softwareRequirements: string;
	};
	search: {
		/** The download page, for a Minecraft `{version}`. */
		download: { title: string; description: string };
		/** A page of the plugin API reference, by its `{title}`. */
		reference: string;
		/** A page of the plugin guide that shares its `{title}` with one of the reference. */
		guide: string;
	};
	pages: {
		benchmarks: { title: string; description: string };
		plugins: { title: string; description: string };
		download: { title: string; description: string };
		profile: {
			title: string;
			description: string;
			/** The section on the card of a profile link that shows no numbers. */
			kicker: string;
			/** A link to a private profile: its numbers are for whoever opens it first. */
			private: { title: string; description: string };
			/** A link to an expired or deleted profile. */
			gone: { title: string; description: string };
		};
		docs: { title: string; kicker: string; docsLabel: string };
	};
	footer: {
		blurb: string;
		theSite: string;
		elsewhere: string;
		calxTheLanguage: string;
		aaenCredit: string;
		licenseLine: string;
		language: string;
	};
	notFound: {
		metaTitle: string;
		kicker: string;
		heading: string;
		body: string;
		home: string;
		docs: string;
	};
	docPage: {
		groups: { running: string; plugins: string; reference: string };
		colSetting: string;
		colDefault: string;
		colWhatItDoes: string;
		emptyVal: string;
		kindLabels: Record<string, string>;
		prev: string;
		next: string;
		morePagesAria: string;
		onThisPage: string;
		sourcePrefix: string;
		sourceSuffix: string;
		sectionLinkAria: string;
	};
	home: {
		srSubtitle: string;
		download: string;
		benchmarks: string;
		preRelease: string;
		whatWorksToday: string;
		differences: { text: string; link: string };
		setup: string;
		start: string;
		warning: string;
		activeServers: { words: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }; caption: string };
		worlds: { title: string; text: string };
		cores: { title: string; text: string };
		plugins: { title: string; text: string };
		uptime: {
			lead: string;
			title: string;
			howItWorks: string;
			strip: {
				caption: string;
				restart: string;
				crash: string;
				calcite: string;
				vanilla: string;
				ticking: string;
				held: string;
				stopped: string;
				startAgain: string;
				started: string;
				gapRestart: string;
				gapCrash: string;
				vanillaStop: string;
				vanillaCrash: string;
				label: string;
			};
			statRestartLabel: string;
			statRestartNote: string;
			statCrashLabel: string;
			statCrashNote: string;
			statLostLabel: string;
			statLostNote: string;
			statDupLabel: string;
			statDupNote: string;
		};
		performance: {
			title: string;
			moreLink: string;
			race: {
				unit: string;
				progress: string;
				done: string;
				again: string;
				clock: string;
				caption: string;
				captionPacks: string;
				aria: string;
			};
		};
		parity: {
			summary: string;
			lead: string;
			title: string;
			moreLink: string;
			steps: [string, string, string, string, string, string, string];
		};
	};
	benchmarks: {
		title: string;
		lead: string;
		onThisPage: string;
		recordedIn: string;
		atCommit: string;
		steel: { port: string; title: string; lead: string; server: string; workers: string; task: string; total: string; note: string; method: string };
		contents: { client: string; worldgen: string; light: string; run: string };
		client: {
			title: string;
			lead: string;
			stat95Label: string;
			stat95Note: string;
			statAllLabel: string;
			statAllNote: string;
			statFlyLabel: string;
			statFlyNote: string;
			statMemLabel: string;
			statMemNote: string;
			fig25Title: string;
			fig100Title: string;
			figNote: string;
			prose: string;
			wholeTable: string;
			rows: [string, string, string, string, string, string, string, string, string, string, string];
		};
		worldgen: {
			title: string;
			switchLabel: string;
			leadVanillaBefore: string;
			leadVanillaAfter: string;
			leadPacksBefore: string;
			leadPacksAfter: string;
			figCpsTitle: string;
			figCpsNote: string;
			figCpuTitle: string;
			figCpuNote: string;
			figScaleTitle: string;
			figScaleNote: string;
			legendCalcite: string;
			legendC2me: string;
			oneThread: string;
			eightThreads: string;
			cols: [string, string, string, string, string, string];
			memCol: string;
			pointsLeftVanilla: [string, string, string, string];
			pointsLeftPacks: [string, string, string, string];
			pointsRightVanilla: [string, string, string, string];
			pointsRightPacks: [string, string, string, string];
			listSep: string;
			andOthers: string;
		};
		light: {
			title: string;
			p1: string;
			p2Before: string;
			p2Link: string;
			p2After: string;
			p3: string;
			figTitle: string;
			figNote: string;
			runBy: string;
			atCommitPrefix: string;
			resultsIn: string;
		};
		run: {
			title: string;
			lead: string;
			comments: [string, string, string, string];
			proseAfter: string;
		};
	};
	plugins: {
		title: string;
		lead: string;
		canTitle: string;
		nativeTitle: string;
		nativePoints: [string, string, string, string];
		wasmTitle: string;
		wasmPoints: [string, string, string, string];
		coversTitle: string;
		coversLead: string;
		whereTitle: string;
		whereLead: string;
		samplesTitle: string;
		samplesLead: string;
		samplesTabLabel: string;
		stressesLabel: string;
		settledTitle: string;
		settledLead: string;
		hostApiLink: string;
		samplesGithubLink: string;
	};
	download: {
		title: string;
		devBefore: string;
		devLink: string;
		licenseTitle: string;
		licenseLead: string;
		gettingStarted: string;
		mitLicense: string;
		nightlyOnGithub: string;
	};
}

export const SERVER_EN: ServerDict = {
	site: {
		title: 'Calcite: Minecraft Java server with full vanilla parity and plugins',
		description: 'A Minecraft: Java Edition server with full vanilla parity, plugins and fast world generation. On Linux and macOS, players stay connected through a crash.',
		phrase: 'Go ahead, crash it.',
		lead: 'A Minecraft: Java Edition server with full vanilla parity, written from scratch in Calx.',
		suffix: ' · calcite Minecraft server',
		notMojang: 'Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.',
		skipToPage: 'Skip to the page',
		softwareSubCategory: 'Minecraft server',
		softwareRequirements: 'Minecraft to join',
	},
	search: {
		download: {
			title: 'Download Calcite for Minecraft {version} (Windows, Linux, macOS)',
			description: 'Calcite is a server for Minecraft: Java Edition {version}. Download it for Windows, Linux or macOS, and see how to set it up and what it needs.',
		},
		reference: '{title} (API reference)',
		guide: '{title} (plugin guide)',
	},
	pages: {
		benchmarks: {
			title: 'Benchmarks',
			description: 'Compare world generation in Calcite, SteelMC, Pumpkin, vanilla, Paper and C2ME. See lighting, join times and flight tests.',
		},
		plugins: {
			title: 'Plugin API',
			description: 'What plugins can do on Calcite: add blocks, items and worlds, replace terrain, mob AI and combat, and reload while people play. Native or in a WASM sandbox.',
		},
		download: {
			title: 'Download',
			description: 'Calcite for Windows, Linux and macOS.',
		},
		profile: {
			title: 'Profiler',
			description: 'Inspect Calcite tick timelines, flamegraphs, entity and block entity hotspots, chunk heatmaps, and lag spikes.',
			kicker: 'Profile',
			private: {
				title: 'Private profile',
				description: 'A Calcite server profile, private to the browser that opens it first and deleted when that tab closes. Its maker can share it for 24 hours.',
			},
			gone: {
				title: 'Profile gone',
				description: 'This Calcite server profile expired or was deleted. Shared profiles last 24 hours, and private ones go when their tab closes.',
			},
		},
		docs: {
			title: 'Docs: running a server',
			kicker: 'Docs',
			docsLabel: 'Docs',
		},
	},
	footer: {
		blurb: 'A Minecraft server written from scratch in Calx.',
		theSite: 'The site',
		elsewhere: 'Elsewhere',
		calxTheLanguage: 'Calx, the language',
		aaenCredit: 'An Aaen Studios project',
		licenseLine: 'Open source under the MIT License. Calcite contains no Mojang code or assets.',
		language: 'Language',
	},
	notFound: {
		metaTitle: 'Not found',
		kicker: '404 · not found',
		heading: 'Nothing was generated here',
		body: "There's no page at this address. It may have moved, or the link may be wrong. The server is generating the chunk it would be in anyway.",
		home: 'Home',
		docs: 'The docs',
	},
	docPage: {
		groups: { running: 'Running a server', plugins: 'Plugins', reference: 'Plugin ABI reference' },
		colSetting: 'Setting',
		colDefault: 'Default',
		colWhatItDoes: 'What it does',
		emptyVal: 'empty',
		kindLabels: {
			bug: 'a vanilla bug, fixed',
			exploit: 'an exploit, closed',
			feature: 'Calcite does more than vanilla',
			identity: 'Calcite says what it is',
			performance: 'a shortcut nothing can see',
			platform: 'where vanilla depends on its system',
		},
		prev: '← before',
		next: 'after →',
		morePagesAria: 'More pages',
		onThisPage: 'On this page',
		sourcePrefix: 'This page is ',
		sourceSuffix: ' in the repo. Change it there, and the site follows.',
		sectionLinkAria: 'Link to this section',
	},
	home: {
		srSubtitle: ', a Minecraft server written in Calx',
		download: 'Download',
		benchmarks: 'Benchmarks',
		preRelease: 'Full vanilla parity overview',
		whatWorksToday: 'Vanilla parity',
		differences: { text: 'Full vanilla survival, worldgen, redstone, mob AI, commands and data packs. None of the deliberate differences change redstone, combat or mob AI.', link: 'What changes in the game' },
		setup: 'Configure a server',
		start: 'Installation guide',
		warning: 'Back up your world before opening it.',
		activeServers: { words: { one: 'active server', other: 'active servers' }, caption: 'Most at once, each day' },
		worlds: { title: 'Moving a vanilla world', text: 'Use a copy of your world folder. Your data packs, whitelist and server.properties work without conversion.' },
		cores: { title: 'Multithreading', text: 'World generation, lighting and saves run on worker threads. So do spawning, growth and weather where players are far apart. Entities tick on one thread.' },
		plugins: { title: 'Plugin support', text: 'Plugins can add blocks, items and worlds, and replace terrain, mob AI or combat. They’re made for Calcite, so Bukkit plugins don’t load.' },
		uptime: {
			lead: 'On Linux and macOS, players stay connected through restarts and crashes. Windows reconnects players after a restart, but a crash stops the server.',
			title: 'Restarts and crashes',
			howItWorks: 'How it works',
			strip: {
				caption: 'Each bar is one tick. The line below tracks the connection. Pauses replay measured downtime.',
				restart: 'restart',
				crash: 'Crash it',
				calcite: 'Calcite',
				vanilla: 'Vanilla',
				ticking: 'ticking',
				held: 'holding every player',
				stopped: 'stopped',
				startAgain: 'Start it again',
				started: 'started again, by hand',
				gapRestart: '{ms} ms',
				gapCrash: 'back in {s} s, {lost} s of play lost',
				vanillaStop: 'everyone disconnected',
				vanillaCrash: 'everyone disconnected, up to {lost} s of play lost',
				label: 'Two lanes of server ticks, drawn as they happen. After a restart or a crash, Calcite’s lane goes on with its players connected, and the lane that works as vanilla does stays stopped.',
			},
			statRestartLabel: 'Hot restart',
			statRestartNote: 'from the last tick on the old build to handover on the new one',
			statCrashLabel: 'Back after a crash',
			statCrashNote: 'across {runs} crashes. The longest recovery took {worst}.',
			statLostLabel: 'Most play lost',
			statLostNote: 'compared with {offRolled} using vanilla’s save schedule',
			statDupLabel: 'Items lost or duplicated',
			statDupNote: 'with vanilla’s save schedule, {low} to {high} of {total} items were duplicated',
		},
		performance: {
			title: 'World generation',
			moreLink: 'Benchmark results and method',
			race: {
				unit: 'chunks a second',
				progress: '{n} of {total}',
				done: 'all {total} in {s} s',
				again: 'Generate again',
				clock: '{s} s',
				caption: 'Each dot is one of {total} chunks. The maps replay measured speeds on an {cpu} (median of {passes} runs): Calcite on Minecraft 26.4.1, Pumpkin on 26.4, Java servers on 26.3.',
				captionPacks: 'Each dot is one of {total} chunks. The maps replay measured speeds with Terralith and Terratonic on an {cpu} running Minecraft 26.3 (median of {passes} runs).',
				aria: '{name}: {v} chunks a second on {threads}',
			},
		},
		parity: {
			title: 'How we check vanilla parity',
			summary: 'Our oracle rig runs the same seeds, probes and {sessions} gameplay sessions on Mojang’s server and Calcite, comparing terrain, light, packets, redstone, mobs and commands bit for bit. Anything that differs outside the deliberate list is a bug.',
			lead: 'We compare each worldgen stage against vanilla using the same seeds. Select a stage to see the whole cross-section at that point.',
			moreLink: 'See the deliberate differences ({diffs})',
			steps: ['structure starts', 'biomes', 'noise', 'surface', 'carvers', 'features', 'light'],
		},
	},
	benchmarks: {
		title: 'Benchmarks',
		lead: 'Except for the separate SteelMC test, all runs used release builds on one {os} machine with a {cpu}, {cores} cores, {threads} threads and {memory} GiB of RAM.',
		onThisPage: 'On this page',
		recordedIn: 'Recorded in ',
		atCommit: ' at commit {commit}.',
		steel: {
			title: 'Calcite and SteelMC',
			lead: 'Rique ran these tests on his own PC ({os}, {cpu}). Both servers requested the same {chunks} chunks around the origin in fresh worlds with the same seed. The servers took turns going first. Times are medians of {passes} runs per setting, using the CPU only.',
			server: 'Server',
			workers: 'Workers',
			task: 'Generation',
			total: 'Start to exit',
			note: 'The bars show chunks per second during the task. The last column includes startup, saving and shutdown. The first test uses SteelMC 0.17.4 for Minecraft 26.3. No players were connected. SteelMC skipped some structure entities.',
			method: 'How to repeat this test',
			port: 'Same Minecraft version · SteelMC development build',
		},
		contents: {
			client: 'Joining and flying',
			worldgen: 'Worldgen',
			light: 'Light',
			run: 'Running them',
		},
		client: {
			title: 'Joining and flying',
			lead: 'Mojang’s client joins a new world and flies straight ahead for {seconds} seconds. Four times a second, we measure how much of its {view}-chunk view has loaded.',
			stat95Label: 'Joining, 95%',
			stat95Note: 'for the client to have 95% of the {chunks} chunks in its view',
			statAllLabel: 'Joining, all',
			statAllNote: 'for all {chunks} of them',
			statFlyLabel: 'Flying at 25×',
			statFlyNote: 'of its view the client had on average at {blocks} blocks a second, and never less than {least}%',
			statMemLabel: 'Memory',
			statMemNote: 'with one player standing still at view {view}; {idle} MiB idle and {peak} MiB at the most',
			fig25Title: 'At 25×, {blocks} blocks a second',
			fig100Title: 'At 100×, {blocks} blocks a second',
			figNote: '% of the view · higher is better',
			prose: "At 25 times vanilla's flying speed the client has nearly all of its view the whole way, and what it's missing is at the edge: the nearest chunk it doesn't have is {nearest} chunks away, at the median. At 100 times it flies {chunksPerSec} chunks a second. The circle ahead of it then needs more new chunks each second than the server can generate and send on this {threads}-thread machine, and within seconds the player has outrun it, while it keeps sending {sent} chunks a second.",
			wholeTable: 'The whole table',
			rows: [
				'Joining, 95% of the chunks',
				'Joining, all of them',
				'Flight speed, blocks a second',
				'Chunks sent a second',
				'View the client had, mean',
				'View the client had, least',
				'Tick while flying, mean',
				'Tick while flying, p99',
				'Memory, idle',
				'Memory, one player still',
				'Memory, at the most',
			],
		},
		worldgen: {
			title: 'Worldgen',
			switchLabel: 'Data packs',
			leadVanillaBefore: "Vanilla's own worldgen through the whole server (generated, lit, saved and compressed) beside Pumpkin, C2ME, Paper and vanilla on the same machine. Calcite runs it with its own ",
			leadVanillaAfter: ", Pumpkin with ChunkLoader, and vanilla, Paper and C2ME with Chunky. Calcite made {rp1} times Pumpkin's rate on one thread ({r1} times C2ME's), and {rp32} times Pumpkin's on 32 ({r32} times C2ME's).",
			leadPacksBefore: 'C2ME publishes a benchmark that generates a world with Terralith and Terratonic, beside Paper and vanilla. Calcite runs it with its own ',
			leadPacksAfter: ", and vanilla, Paper and C2ME run it with Chunky, on the same machine and set up as C2ME's is. Calcite made {r1} times as many chunks a second as C2ME on one thread, and {r32} times as many on 32.",
			figCpsTitle: 'Chunks a second',
			figCpsNote: 'higher is better',
			figCpuTitle: 'CPU time for the whole launch',
			figCpuNote: 'seconds, warm-up included · less is better',
			figScaleTitle: 'Chunks a second, by threads',
			figScaleNote: 'higher is better',
			legendCalcite: 'Calcite, at {commit}',
			legendC2me: 'C2ME',
			oneThread: '1 thread',
			eightThreads: '8 threads',
			cols: ['threads', 'Calcite', 'C2ME', 'Paper', 'vanilla', 'Calcite CPU, s'],
			memCol: "Calcite's memory, MiB",
			pointsLeftVanilla: [
				"Vanilla terrain with no data packs, on C2ME's seed, {seed} (Linux, median of {passes} rotating passes, one server at a time). Calcite ran on Minecraft 26.4.1 and Pumpkin on 26.4; Java baselines are from 26.3 on the same machine.",
				'Each launch starts on a new world with a {warmup}-block warm-up around the origin, then measures a {radius}-block radius around 1,000,000, 1,000,000: {chunks} chunks.',
				'The Java servers run on JDK 25 with C2ME’s flags and a 16 GiB heap touched up front, so their peak memory is that heap and isn’t compared. Calcite peaked at 761 to 1,307 MiB RSS and Pumpkin at 668 to 1,079 MiB.',
				'On a long run, vanilla with Chunky fills its heap, so it’s given vanilla’s own save-all flush every 120 seconds, which costs it about 8%. C2ME’s benchmark gives vanilla a patched Chunky that isn’t published.',
			],
			pointsLeftPacks: [
				"The packs are {packs}, on C2ME's seed, {seed}, on Minecraft 26.3 (Linux, median of {passes} rotating passes, one server at a time).",
				'Each launch starts on a new world with a {warmup}-block warm-up around the origin, then measures a {radius}-block radius around 1,000,000, 1,000,000: {chunks} chunks.',
				'The Java servers run on JDK 25 with C2ME’s flags and a 16 GiB heap touched up front, so their peak memory is that heap and isn’t compared.',
				'On a long run, vanilla with Chunky fills its heap, so it’s given vanilla’s own save-all flush every 120 seconds, which costs it about 8%. C2ME’s benchmark gives vanilla a patched Chunky that isn’t published.',
			],
			pointsRightVanilla: [
				'Calcite at {commit}. Pumpkin {pumpkin} (Anvil, ZLib level 6, default lighting) with ChunkLoader {chunkloader} (batch size 256, auto-throttle off). Vanilla on Fabric {fabric}, Paper {paper} and C2ME {c2me}, each with Chunky {chunky}, at {othersCommit}.',
				'Pumpkin has no worldgen worker-thread setting, so below 32 threads it is pinned with taskset (P-cores first) and runs unrestricted at 32, reaching 1,346 chunks a second. Paper peaked around 827 at 16 threads, and vanilla leveled off around 230 to 253 from 8 threads up.',
				'The rig checks Calcite’s Overworld, Nether and End generation against vanilla block for block on its seed grid. Pumpkin’s saved .mca chunks reach minecraft:full with sky and block light populated, without a structures compound.',
				'C2ME’s own benchmark uses a 3,072-block radius, which takes vanilla hours on one thread. This one is smaller so all five servers can run across six thread counts over three passes.',
			],
			pointsRightPacks: [
				'Calcite at {commit}. Vanilla on Fabric {fabric}, Paper {paper} and C2ME {c2me}, each with Chunky {chunky}, at {othersCommit}.',
				'Paper peaked around 408 chunks a second at 16 threads and stayed flat at 32. Vanilla leveled off around 90 a second from 8 threads up.',
				'The rig checks a sample of 264 of the chunks Calcite generates with the packs, and every one has what must be vanilla’s.',
				'C2ME’s own benchmark uses a 3,072-block radius, which takes vanilla hours on one thread. This one is smaller so all four servers can run across six thread counts over three passes.',
			],
			listSep: ', ',
			andOthers: ' and ',
		},
		light: {
			title: 'Light',
			p1: "The rig runs its light probe on vanilla's server and on Calcite, 15 times each after a warm-up, on three workloads, and checks that the two engines give every block the same light level, from 0 to 15. They did in every run.",
			p2Before: 'How the rig checks the rest of vanilla, block for block and packet for packet, is in ',
			p2Link: 'Moving from vanilla or Paper',
			p2After: '.',
			p3: "A flat world's light is the sky's, one level at a time, so there's little work either way. Terrain is where the difference shows.",
			figTitle: 'Milliseconds to light, median of 15',
			figNote: 'less is better',
			runBy: 'Run by ',
			atCommitPrefix: ' at commit {commit}. The results are in ',
			resultsIn: '.',
		},
		run: {
			title: 'Running them',
			lead: 'From the repo, with Calx. The client and worldgen benchmarks build the release server first. The client benchmark needs a desktop with Minecraft: Java Edition installed.',
			comments: [
				'# a real client, joining and flying',
				'# Calcite and Pumpkin on vanilla worldgen (3 rotating passes)',
				'# full rotating worldgen suite: Calcite, C2ME, Paper and vanilla, with and without packs',
				"# light, beside vanilla's engine",
			],
			proseAfter: " has how each one is set up, and the history of every number. The site reads the results files when it's built, so a newly recorded run shows up here with the next deploy.",
		},
	},
	plugins: {
		title: 'Plugins',
		lead: 'Calcite loads native Calx plugins and sandboxed WebAssembly plugins. Both use the same API.',
		canTitle: 'What plugins can do',
		nativeTitle: 'Native Calx plugins',
		nativePoints: [
			'Each one compiles to a shared library against the host API. The server gets them ready in parallel as it starts, then loads them in order.',
			'The compiler checks where code may run, so a handler can’t touch another region’s part of the world.',
			'The compiler puts cheap budget checks in loops, so a call stuck in one is stopped without a sandbox. A panic ends only that plugin’s call.',
			'A new build can be swapped in between ticks. Saved records stay, and a hook converts those an older version stored.',
		],
		wasmTitle: 'WASM plugins',
		wasmPoints: [
			'The same API, as imports, in Wasmtime. A plugin gets the capabilities it asks for unless the server owner denies them. With require-trusted-plugins on, the owner has to grant most of them.',
			'The runtime keeps the budgets, so a plugin from someone you don’t know can’t hold up the tick.',
			'The SDK is for Calx. A module built from another language has to import the calcite_v1 functions itself.',
			'A Calx plugin that stays within the API can be built either way from the same source.',
		],
		coversTitle: 'What the API covers',
		coversLead: 'Each part of the API has a guide page. Native and WASM plugins call the same functions.',
		whereTitle: 'Where code runs',
		whereLead: 'The API separates work in one region from server-wide tasks. Entities still tick on one thread.',
		samplesTitle: 'Sample plugins',
		samplesLead: 'The first drafts helped shape Calx and the API. Today you can build these plugins with the SDK as native libraries or as WebAssembly modules. Calcite tests both builds on a test server.',
		samplesTabLabel: 'Sample plugins',
		stressesLabel: 'Stresses:',
		settledTitle: 'What the samples settled',
		settledLead: 'Drafting them settled how the API has to work. The points that became decisions are in the decision log.',
		hostApiLink: 'The host API, call by call',
		samplesGithubLink: 'The samples on GitHub',
	},
	download: {
		title: 'Download',
		devBefore: 'Back up your world before opening it.',
		devLink: 'Vanilla parity',
		licenseTitle: 'License',
		licenseLead: 'Calcite is open source under the MIT License. Anyone can run or offer it, commercial servers and hosting companies included. Each archive has LICENSE and NOTICE in it.',
		gettingStarted: 'Getting started',
		mitLicense: 'MIT License',
		nightlyOnGithub: 'The nightly on GitHub',
	},
};
