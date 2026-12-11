export interface ServerDict {
	site: {
		title: string;
		description: string;
		lead: string;
		suffix: string;
		notMojang: string;
		skipToPage: string;
		softwareSubCategory: string;
		softwareRequirements: string;
	};
	pages: {
		benchmarks: { title: string; description: string };
		plugins: { title: string; description: string };
		download: { title: string; description: string };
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
	tickBand: {
		oneTick: string;
		caption: string;
		average: string;
		p99: string;
		longest: string;
	};
	docPage: {
		groups: { running: string; pluginsDone: string; pluginsDesign: string };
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
		uptime: {
			title: string;
			leadBefore: string;
			leadAfter: string;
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
		whatItDoes: {
			title: string;
			lead: string;
			guideLink: string;
			inProgress: string;
			notBuiltYet: string;
			features: { title: string; text: string; phase: number; pending?: string }[];
		};
		performance: {
			title: string;
			lead: string;
			moreLink: string;
			stat100Label: string;
			stat100Note: string;
			statJoinLabel: string;
			statJoinNote: string;
			statMemLabel: string;
			statMemNote: string;
			statLightLabel: string;
			statLightNote: string;
			race: {
				unit: string;
				progress: string;
				done: string;
				again: string;
				clock: string;
				caption: string;
				aria: string;
			};
		};
		parity: {
			title: string;
			lead: string;
			moreLink: string;
			stripCaption: string;
			steps: [string, string, string, string, string, string, string];
			points: [string, string, string, string, string, string];
		};
		plugins: {
			title: string;
			lead: string;
			points: [string, string, string, string];
			moreLink: string;
			excerptDone: string;
			excerptDraft: string;
		};
		getStarted: {
			title: string;
			lead: string;
			moreLink: string;
			downloadNightly: string;
			releaseOnGithub: string;
			setupLink: string;
			setupAfter: string;
			licenseBefore: string;
			licenseLink: string;
			licenseAfter: string;
			buildFromSource: string;
			buildIntro: string;
			yourSystem: string;
			commentInstallCalx: string;
			commentBuildCalcite: string;
			commentStart: string;
		};
	};
	benchmarks: {
		title: string;
		lead: string;
		onThisPage: string;
		recordedIn: string;
		atCommit: string;
		contents: { bots: string; client: string; worldgen: string; light: string; run: string };
		bots: {
			title: string;
			lead: string;
			statMeanLabel: string;
			statMeanNote: string;
			statP99Label: string;
			statP99Note: string;
			statJoinLabel: string;
			statJoinNote: string;
			statMemLabel: string;
			statMemNote: string;
			colWin: string;
			colLinux: string;
			rows: [string, string, string, string, string, string, string, string, string];
			prose: string;
			proseOthers: string;
		};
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
			comments: [string, string, string, string, string];
			proseAfter: string;
		};
	};
	plugins: {
		title: string;
		lead: string;
		notBuiltTitle: string;
		notBuiltBody: string;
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
		leadBefore: string;
		leadLink: string;
		leadAfter: string;
		devTitle: string;
		devBefore: string;
		devLink: string;
		devAfter: string;
		builtFrom: string;
		committedOn: string;
		withCalxAt: string;
		notesBefore: string;
		notesLink: string;
		notesMid: string;
		notesSetupLink: string;
		notesAfter: string;
		setupTitle: string;
		setupLead: string;
		firstStartTitle: string;
		firstStartLead: string;
		cards: [[string, string], [string, string], [string, string]];
		licenseTitle: string;
		licenseLead: string;
		gettingStarted: string;
		mitLicense: string;
		nightlyOnGithub: string;
	};
}

export const SERVER_EN: ServerDict = {
	site: {
		title: 'calcite · a Minecraft server written in Calx',
		description: 'A Minecraft server written from scratch in Calx that runs the world on every core and keeps players connected through restarts and crashes.',
		lead: 'A Minecraft server written from scratch in Calx. It runs the world on every core, updates without disconnecting anyone, and has players back in play a second after a crash.',
		suffix: ' · calcite Minecraft server',
		notMojang: 'Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.',
		skipToPage: 'Skip to the page',
		softwareSubCategory: 'Minecraft server',
		softwareRequirements: 'Minecraft to join',
	},
	pages: {
		benchmarks: {
			title: 'Benchmarks',
			description: 'Worldgen, lighting, and tick benchmarks against Vanilla, Paper, and C2ME.',
		},
		plugins: {
			title: 'Plugins',
			description: 'Native Calx and sandboxed WASM plugin API.',
		},
		download: {
			title: 'Download',
			description: 'Nightly builds for Windows, Linux, and macOS.',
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
	tickBand: {
		oneTick: '50 ms, one tick',
		caption: "A tick has 50 ms, here the window's width. At its left end is how much of it Calcite took with 100 players joining, walking outward and chatting, over {runs} runs. The rest of the band is time the tick had to spare.",
		average: '{ms} on average',
		p99: '{ms} at the 99th percentile',
		longest: '{ms} the longest',
	},
	docPage: {
		groups: { running: 'Running a server', pluginsDone: 'Plugins', pluginsDesign: 'Plugins, in design' },
		colSetting: 'Setting',
		colDefault: 'Default',
		colWhatItDoes: 'What it does',
		emptyVal: 'empty',
		kindLabels: {
			bug: 'a vanilla bug, fixed',
			exploit: 'an exploit, closed',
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
		preRelease: 'pre-release',
		whatWorksToday: 'What works today',
		uptime: {
			title: 'Restarts and crashes',
			leadBefore: 'Run ',
			leadAfter: " and a new build takes over with every player still in the world. After a crash, a supervisor holds every connection and has players back where they were. Vanilla disconnects everyone for both. On Windows, a restart reconnects players by itself, with a moment's loading screen, and a crash stops the server as on vanilla.",
			howItWorks: 'How it works',
			strip: {
				caption: 'Each bar is a tick, drawn as it happens, 20 a second, and the line under a lane is its players’ connection. A restart and a crash take as long here as they were measured to. The lower lane stops and saves as vanilla does, and has to be started again by hand.',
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
			statRestartNote: 'from the freeze to the new build having every player, and nobody disconnects',
			statCrashLabel: 'Back after a crash',
			statCrashNote: 'in play again, over {runs} crashes; {worst} at worst',
			statLostLabel: 'Most play lost',
			statLostNote: 'in any crash; {offRolled} saving as vanilla does',
			statDupLabel: 'Items lost or duplicated',
			statDupNote: '{offDuplicated} duplicated saving as vanilla does',
		},
		whatItDoes: {
			title: 'What it does',
			lead: 'Calcite is written from scratch, with no code from vanilla, Paper or any other server.',
			guideLink: 'The guide to running a server',
			inProgress: 'in progress',
			notBuiltYet: 'not built yet',
			features: [
				{ title: 'Every core', text: 'Worldgen, lighting, chunk I/O, packet encoding, compression and saving run across cores off the tick thread, with the same result on one thread as on 32. The simulation tick still runs on one thread; parallel lockstep regions are planned.', phase: 8, pending: 'region ticks not built yet' },
				{ title: 'Survival as vanilla plays it', text: 'Mobs and their AI, breeding and spawning, redstone, fluids, combat, crafting, enchanting, brewing, trading, raids, the Ender Dragon and the Wither.', phase: 6 },
				{ title: 'The same files', text: 'Vanilla’s server.properties, ops, whitelist and ban lists, where vanilla keeps them, and vanilla’s commands. Moving a server over is starting a different program in the same folder.', phase: 4 },
				{ title: 'Worlds and data packs', text: 'Worlds are saved in vanilla’s format and move both ways. Packs such as Terralith generate as on vanilla, and their functions, loot tables and recipes work, with /reload.', phase: 5 },
				{ title: 'Logins and proxies', text: 'Online and offline mode, signed chat checked as vanilla checks it, and Velocity’s modern forwarding.', phase: 4 },
				{ title: 'Pregeneration', text: 'The pregen command is built in and takes Chunky’s subcommands. A task carries on after a restart, and steps aside while players are loading in.', phase: 5 },
				{ title: 'The console', text: 'A live dashboard on a terminal, and vanilla’s exact log lines in a file or a pipe, so hosting panels read it as they read vanilla.', phase: 4 },
				{ title: 'Recording and replay', text: 'A server can record everything it’s sent and replay it later, tick for tick, so a bug a player hit can be seen again and its fix checked.', phase: 5 },
				{ title: 'Updates', text: 'update fetches the newest build for your Minecraft version, checks it against the release’s checksums and restarts into it with everyone still connected. update rollback goes back, and upgrade moves a world to a newer Minecraft version, with a backup first.', phase: 4 },
			],
		},
		performance: {
			title: 'Performance',
			lead: 'Worldgen, lighting, chunk I/O, encoding, compression and saving run on other threads across every core, keeping that work off the tick. Parallel region ticking is not built yet. These numbers are from recorded runs on one machine, an {cpu} with {threads} threads on {os}.',
			moreLink: 'How each was measured, and against what',
			stat100Label: '100 players',
			stat100Note: 'a tick on average, with 100 players joining, walking outward and chatting; a tick has 50 ms',
			statJoinLabel: 'Joining',
			statJoinNote: "for Mojang's client to load all {chunks} chunks of a new world at view distance {view}",
			statMemLabel: 'Memory',
			statMemNote: 'held by an idle server, and {still} MiB with one player at view distance {view}',
			statLightLabel: 'Light',
			statLightNote: 'the speed of vanilla’s engine on terrain, with the same light in every block',
			race: {
				unit: 'chunks a second',
				progress: '{n} of {total}',
				done: 'all {total} in {s} s',
				again: 'Generate again',
				clock: '{s} s',
				caption: 'Each square is the benchmark’s {total} chunks of one world from above, a dot a chunk, generated a region file at a time. Each fills at the rate that server recorded, in real time, on the same machine: an {cpu}, Minecraft 26.3, the median of {passes} passes.',
				aria: '{name}: {v} chunks a second on {threads}',
			},
		},
		parity: {
			title: 'Vanilla parity',
			lead: "A test rig gives vanilla's server and Calcite the same inputs and compares what comes out bit for bit, so a near miss counts as a failure. When matching vanilla and being fast pull apart, vanilla wins wherever a player, a farm or a data pack could notice.",
			moreLink: 'Worlds, vanilla and the differences',
			stripCaption: "A world is made in steps, and a chunk takes its next only once the chunks around it have taken theirs, so the edge of a world being made looks like this strip. Each chunk here is a step further on than the one to its left, and replays that step. Under each step is how many of the rig's cases compare it with vanilla's.",
			steps: ['structure starts', 'biomes', 'noise', 'surface', 'carvers', 'features', 'light'],
			points: [
				'Worldgen passes the rig’s suites in the Overworld, the Nether and the End, on a grid of seeds.',
				'With Terralith and Terratonic, every one of 264 sampled chunks has what must be vanilla’s.',
				'Light matches vanilla’s exactly: every block gets the same light level, from 0 to 15.',
				'A bot plays more than {played} scenarios on vanilla’s server and on Calcite, and every packet each sends is compared: logins, mobs, redstone, combat, trading, raids, the Ender Dragon and the rest.',
				'Worlds move between vanilla and Calcite in both directions.',
				'The {diffs} places Calcite differs on purpose are listed, each a vanilla bug fixed or a limit stated.',
			],
		},
		plugins: {
			title: 'Plugins',
			lead: 'Every plugin is written against one host API. Native plugins are Calx and run at full speed. WASM plugins can come from any language that builds to WASM, and run in a sandbox that stops a runaway one.',
			points: [
				'A command is a function, and the client tab-completes and checks its arguments.',
				'Events are typed, and run in the region where they happen.',
				'Plugins keep data on players, chunks and entities, saved with the world.',
				'Reloading a plugin keeps its state, and every plugin is profiled all the time.',
			],
			moreLink: 'More on plugins',
			excerptDone: 'From the homes sample plugin.',
			excerptDraft: 'From the homes sample plugin, in the draft syntax the API was designed with. It compiles once the plugin host is built.',
		},
		getStarted: {
			title: 'Get started',
			lead: "Download last night's build for Windows, Linux or macOS (x86-64 and ARM64) and start it in a folder of its own, as you would vanilla's server. Or set it up first, and the download comes with its settings, its whitelist and its icon in it.",
			moreLink: 'Getting started',
			downloadNightly: 'Download nightly',
			releaseOnGithub: 'Release on GitHub',
			setupLink: 'Set it up first',
			setupAfter: ': start from a preset, list who may join, give it a name and an icon, and the download comes ready to start.',
			licenseBefore: 'Calcite is open source under the ',
			licenseLink: 'MIT License',
			licenseAfter: ': anyone can run it or offer it to customers, no separate license needed.',
			buildFromSource: 'Or build it from source',
			buildIntro: 'Install Calx, then build Calcite with one command.',
			yourSystem: 'Your system',
			commentInstallCalx: '# install Calx',
			commentBuildCalcite: '# build Calcite',
			commentStart: '# start it, then join localhost',
		},
	},
	benchmarks: {
		title: 'Benchmarks',
		lead: 'Every benchmark runs the release build on one machine: an {cpu} with {cores} cores and {threads} threads, {memory} GiB of memory and {os}. Each number below is a recorded run, with the commit it ran at, and each benchmark runs again with one command. CI runners are too noisy to compare, so none of these come from CI.',
		onThisPage: 'On this page',
		recordedIn: 'Recorded in ',
		atCommit: ' at commit {commit}.',
		contents: {
			bots: '100 players',
			client: 'Joining and flying',
			worldgen: 'Worldgen',
			light: 'Light',
			run: 'Running them',
		},
		bots: {
			title: '100 players',
			lead: 'This one runs on every commit that might change the tick or the network. 100 bots join a flat world, {rate} a second, then walk outward in their own directions so each keeps being sent new chunks, and chat to everyone every 10 seconds, for {seconds} seconds. View and simulation distance are {view}. The numbers are the median of {runs} runs.',
			statMeanLabel: 'Tick, mean',
			statMeanNote: 'of the 50 ms a tick has, on Windows',
			statP99Label: 'Tick, p99',
			statP99Note: 'and {max} ms at the most',
			statJoinLabel: 'Joining',
			statJoinNote: 'for a bot to have all its chunks, the median',
			statMemLabel: 'Memory',
			statMemNote: 'at the most, with all 100 in',
			colWin: 'Windows 11',
			colLinux: 'Linux, WSL 2',
			rows: [
				'Tick, mean',
				'Tick, p99',
				'Tick, longest',
				'Ticks a second',
				'Tick while joining, mean',
				'Joining, median',
				'CPU time, all threads',
				'Peak memory',
				'Chunks sent',
			],
			prose: "The tick times come from the server itself, over the steady part of the run. A single run's mean moves by about 10% with whatever else the machine is doing, so a result more than 5% worse than the recorded one is run ten more times before anyone looks into it. Ticks while players join are slower on Linux than on Windows on the same machine, and the cause isn't known yet.",
			proseOthers: ' The same load on Paper, Folia and Pumpkin is measured in Phase 8.',
		},
		client: {
			title: 'Joining and flying',
			lead: "Bots wait for the server, but a real client asks for chunks as fast as it can take them, so this one uses Mojang's own client at render and view distance {view}, on a new world. It joins, waits, and then flies straight ahead for {seconds} seconds. A relay between them counts, four times a second, how much of the circle of {view} chunks around the player the client has.",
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
			prose: "At 25 times vanilla's flying speed the client has nearly all of its view the whole way, and what it's missing is at the edge: the nearest chunk it doesn't have is {nearest} chunks away, at the median. At 100 times it flies {chunksPerSec} chunks a second. The circle ahead of it then needs more new chunks each second than {threads} threads can generate, and within seconds the player has outrun them, while the server keeps sending {sent} chunks a second.",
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
			leadVanillaBefore: "Vanilla's own worldgen through the whole server — generated, lit, saved and compressed — beside C2ME, Paper and vanilla on the same machine. Calcite runs it with its own ",
			leadVanillaAfter: ", and vanilla, Paper and C2ME run it with Chunky. Calcite made {r1} times C2ME's rate on one thread, and {r32} times as many on 32.",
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
				"Vanilla terrain with no data packs, on C2ME's seed, {seed}, on Minecraft 26.3 (Linux, median of {passes} rotating passes, one server at a time).",
				'Each launch starts on a new world with a {warmup}-block warm-up around the origin, then measures a {radius}-block radius around 1,000,000, 1,000,000: {chunks} chunks.',
				'The Java servers run on JDK 25 with C2ME’s flags and a 16 GiB heap touched up front, so their peak memory is that heap and isn’t compared.',
				'On a long run, vanilla with Chunky fills its heap, so it’s given vanilla’s own save-all flush every 120 seconds, which costs it about 8%. C2ME’s benchmark gives vanilla a patched Chunky that isn’t published.',
			],
			pointsLeftPacks: [
				"The packs are {packs}, on C2ME's seed, {seed}, on Minecraft 26.3 (Linux, median of {passes} rotating passes, one server at a time).",
				'Each launch starts on a new world with a {warmup}-block warm-up around the origin, then measures a {radius}-block radius around 1,000,000, 1,000,000: {chunks} chunks.',
				'The Java servers run on JDK 25 with C2ME’s flags and a 16 GiB heap touched up front, so their peak memory is that heap and isn’t compared.',
				'On a long run, vanilla with Chunky fills its heap, so it’s given vanilla’s own save-all flush every 120 seconds, which costs it about 8%. C2ME’s benchmark gives vanilla a patched Chunky that isn’t published.',
			],
			pointsRightVanilla: [
				'Calcite at {commit}. Vanilla on Fabric {fabric}, Paper {paper} and C2ME {c2me}, each with Chunky {chunky}, at {othersCommit}.',
				'Paper peaked around 827 chunks a second at 16 threads and dipped slightly at 32. Vanilla leveled off around 230 to 253 a second from 8 threads up.',
				'The rig checks Calcite’s Overworld, Nether and End generation against vanilla block for block on its seed grid.',
				'C2ME’s own benchmark uses a 3,072-block radius, which takes vanilla hours on one thread. This one is smaller so all four servers can run across six thread counts over three passes.',
			],
			pointsRightPacks: [
				'Calcite at {commit}. Vanilla on Fabric {fabric}, Paper {paper} and C2ME {c2me}, each with Chunky {chunky}, at {othersCommit}.',
				'Paper peaked around 408 chunks a second at 16 threads and stayed flat at 32. Vanilla leveled off around 90 a second from 8 threads up.',
				'The rig checks a sample of 264 of the chunks Calcite generates with the packs, and every one has what must be vanilla’s.',
				'C2ME’s own benchmark uses a 3,072-block radius, which takes vanilla hours on one thread. This one is smaller so all four servers can run across six thread counts over three passes.',
			],
			andOthers: ' and ',
		},
		light: {
			title: 'Light',
			p1: "The rig runs its light probe on vanilla's server and on Calcite, 15 times each after a warm-up, on three workloads, and checks that the two engines give every block the same light level, from 0 to 15. They did in every run.",
			p2Before: 'How the rig checks the rest of vanilla, block for block and packet for packet, is in ',
			p2Link: 'Worlds and vanilla',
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
			lead: 'From the repo, with Calx. Each one builds the release server first. The client benchmark needs a desktop with Minecraft: Java Edition installed.',
			comments: [
				'# 100 players',
				'# a real client, joining and flying',
				'# full rotating worldgen suite: Calcite, C2ME, Paper and vanilla, with and without packs',
				"# Calcite alone on vanilla's own worldgen",
				"# light, beside vanilla's engine",
			],
			proseAfter: " has how each one is set up, and the history of every number. The site reads the results files when it's built, so a newly recorded run shows up here with the next deploy.",
		},
	},
	plugins: {
		title: 'Plugins',
		lead: 'Calcite has one plugin API and two ways to run a plugin. Native plugins are written in Calx and compiled, and run at full speed. WASM plugins can be written in any language that builds to WASM, and run in a sandbox.',
		notBuiltTitle: 'Not built yet',
		notBuiltBody: "The plugin host comes once simulation is done. Until then the API on this page is a sketch, and the samples are in Calx's draft syntax. The host is done when all five samples run on it.",
		nativeTitle: 'Native Calx plugins',
		nativePoints: [
			'Each one compiles to a shared library against the host API, and they load in parallel as the server starts.',
			'The compiler checks where code may run, so a handler can’t touch another region’s part of the world.',
			'The compiler puts cheap budget checks in loops, so a plugin stuck in one is stopped without a sandbox. A panic stops only the plugin that panicked.',
			'A new build can be swapped in between ticks, with a hook to carry the old one’s state over.',
		],
		wasmTitle: 'WASM plugins',
		wasmPoints: [
			'The same API, as imports, in Wasmtime. Each plugin is granted its capabilities one by one.',
			'The runtime keeps the budgets, so a plugin from someone you don’t know can’t hold up the tick.',
			'Any language that builds to WASM can be used. SDKs are generated from the API, starting with Rust.',
			'A Calx plugin that stays within the API can be built either way from the same source.',
		],
		coversTitle: 'What the API covers',
		coversLead: 'The API was sketched against one rule: anything plugins commonly need should take a few lines, and work the same in both kinds of plugin.',
		whereTitle: 'Where code runs',
		whereLead: 'Calcite splits the world into regions that tick on every core. A plugin has one instance in each region and one global instance, and they talk by messages, so plugins scale with the server and never tie it to one thread.',
		samplesTitle: 'The five samples',
		samplesLead: 'These were written before Calx or the API existed, to find out what both would need. Phase 7 ports them to the real syntax and tests the plugin host with them, and Phase 9 turns them into tutorials.',
		samplesTabLabel: 'Sample plugins',
		stressesLabel: 'Stresses:',
		settledTitle: 'What the samples settled',
		settledLead: 'Writing them settled how the API has to work. The points that became decisions are in the decision log.',
		hostApiLink: 'The host API, call by call',
		samplesGithubLink: 'The samples on GitHub',
	},
	download: {
		title: 'Download',
		leadBefore: "There's no release of Calcite yet. Each night the newest commit whose tests passed is built for Windows, Linux and macOS, and those builds are here. To build it yourself instead, ",
		leadLink: 'Getting started',
		leadAfter: ' says how.',
		devTitle: 'Development builds',
		devBefore: "A nightly has passed Calcite's tests and nothing more. Back up a world before you open it with one. ",
		devLink: 'What works today',
		devAfter: ' says what Calcite does so far.',
		builtFrom: 'Built from ',
		committedOn: ', committed on {date}, with Calx at ',
		withCalxAt: '. ',
		notesBefore: "Every build's notes and checksums are on ",
		notesLink: 'the release on GitHub',
		notesMid: '. Or ',
		notesSetupLink: 'set it up first',
		notesAfter: ', and the download comes with its settings in it.',
		setupTitle: 'Set it up first',
		setupLead: "Pick how the server should run, and the download comes ready: server.properties, the whitelist and ops, Calcite's own settings and the icon, in the folder it unpacks to. It's all put together in your browser, so nothing you set is sent anywhere, except the names you look up, which go to Mojang.",
		firstStartTitle: 'The first start',
		firstStartLead: "Calcite keeps its files in the folder it's started in, as vanilla does, and the archive unpacks to a folder of its own, so it can start right there.",
		cards: [
			['Settings', 'It writes server.properties with every setting vanilla has, at its default, and eula.txt, and stops, as vanilla does. Set eula=true in eula.txt to agree to Minecraft’s EULA, and start it again. Then it writes calcite.properties with its own settings.'],
			["Vanilla's data", "It reads vanilla's data from Minecraft's client jar: the game's copy if a launcher has installed it, or else just the part of the jar that holds it, downloaded from Mojang and checked against its pinned hash."],
			['Players', 'The whitelist is on, as vanilla’s is by default. List the players in the setup above, or turn it off with white-list=false, or list each player in whitelist.json, then restart it.'],
		],
		licenseTitle: 'License',
		licenseLead: 'Calcite is open source under the MIT License. Anyone can run or offer it, commercial servers and hosting companies included. Each archive has LICENSE and NOTICE in it.',
		gettingStarted: 'Getting started',
		mitLicense: 'MIT License',
		nightlyOnGithub: 'The nightly on GitHub',
	},
};
