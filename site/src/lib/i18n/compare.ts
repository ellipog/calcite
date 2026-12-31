// The page that compares Minecraft server software. What it says about the other servers is checked
// by hand against their own sites and download lists: change `CHECKED` when that's done again.
// Text is one line of Markdown each, and a link to a page of this site starts with a slash.

import { COMPARE_DE } from './compare-de';
import { COMPARE_ES } from './compare-es';
import { COMPARE_JA } from './compare-ja';
import { COMPARE_NB } from './compare-nb';
import { COMPARE_PL } from './compare-pl';
import { COMPARE_PT } from './compare-pt';
import { COMPARE_RU } from './compare-ru';
import { COMPARE_SV } from './compare-sv';
import { COMPARE_ZH } from './compare-zh';
import type { Locale } from './config';

export const COMPARE = '/minecraft-server-software';

/** The day the other servers were last looked up. */
export const CHECKED = '2026-12-29';

export interface CompareDict {
	title: string;
	/** The title in a browser's tab and in search results. */
	full: string;
	description: string;
	/** `{date}` is the day in `CHECKED`. */
	lead: string;
	checked: string;
	nav: string;
	picks: {
		title: string;
		items: { want: string; pick: string; text: string }[];
	};
	table: {
		title: string;
		columns: string[];
		rows: string[][];
	};
	speed: {
		title: string;
		/** `{cpu}` and `{os}` are the machine's. */
		text: string;
		server: string;
		threads: (n: number) => string;
		c2me: string;
	};
	questions: {
		title: string;
		items: { q: string; a: string }[];
	};
}

export const COMPARE_EN: CompareDict = {
	title: 'Minecraft server software',
	full: 'Minecraft server software compared: Paper, Fabric, Calcite and more',
	description: 'Which Minecraft server software to pick: Vanilla, Paper, Purpur, Folia, Fabric, NeoForge, Pumpkin, Basalt and Calcite, with the plugins and mods each one runs.',
	lead: 'Which one is good for you depends on what you want to run: plugins, mods or plain vanilla. These are nine servers for Minecraft: Java Edition. We make one of them, Calcite.',
	checked: 'Checked on {date}',
	nav: 'Server software',
	picks: {
		title: 'Which one to pick',
		items: [
			{
				want: "You want vanilla survival, and restarts that don't kick anyone",
				pick: '[Calcite](/)',
				text: "Calcite is made to play exactly like vanilla, and [we compare it with Mojang's server](/docs/vanilla) to check. On Linux and macOS, players stay connected [when it restarts, updates or crashes](/docs/hosting). It's new: 1.0 came out on 26 December 2026.",
			},
			{
				want: 'You want plugins that already exist for Paper, Spigot or Bukkit',
				pick: '[Paper](https://papermc.io/software/paper)',
				text: "Most Minecraft plugins are made for these three, and Paper runs them. It's made to be faster than vanilla, and it changes some of vanilla's behavior. Its docs say [a completely vanilla game isn't possible on it](https://docs.papermc.io/paper/vanilla/).",
			},
			{
				want: 'You want to make plugins, or have ones that change the game itself',
				pick: '[Calcite](/plugins)',
				text: "Its plugins can add blocks, items and worlds, and [replace terrain, mob AI, combat or redstone](/docs/providers). You write them in Calx and can [reload them while people play](/docs/reloading), and one made for 1.0 works in every 1.x. There are far fewer than for Paper. We're making a converter for Paper plugins, but it isn't out yet.",
			},
			{
				want: 'You want mods',
				pick: '[Fabric](https://fabricmc.net/use/server/), [NeoForge](https://neoforged.net/) or [Calcite](/plugins/create)',
				text: "For a modpack, take Fabric or NeoForge, whichever its mods are made for. Calcite doesn't load mods, but a mod can be ported to it as a plugin. The first big one is [Create Onward](/plugins/create), an unofficial port of Create with its trains and contraptions. Players need [its mod for Fabric](https://github.com/ellipog/create-onward/releases/latest).",
			},
			{
				want: 'You have many players, spread far apart',
				pick: '[Calcite](/) or [Folia](https://papermc.io/software/folia)',
				text: "Both use several threads. Calcite makes chunks on their own threads, and [with three processors or more](/docs/configuration#multithreading) it also spawns mobs, grows crops and runs the weather on several. Mobs still move on one. Folia, built on Paper, runs everything in an area on its own thread, mobs too. Its docs recommend [at least 16 cores and list the commands it turns off](https://docs.papermc.io/folia/faq/), such as `/scoreboard` and `/function`, and it only loads plugins marked for Folia. We haven't measured which one holds more players.",
			},
			{
				want: 'You want Java and Bedrock players on one server',
				pick: '[Paper](https://papermc.io/software/paper) or [Calcite](/plugins/bedrock)',
				text: "Both need a plugin. Paper has [Geyser](https://geysermc.org/). Calcite has [Bedrock Bridge](/plugins/bedrock), which runs Geyser inside the server. It's a preview, it needs Java 21, and you have to turn off the restarts that keep players connected. [Basalt](https://basaltmc.org/docs/server/compatibility) supports Bedrock directly, but does not verify Bedrock identities. `/ban`, `/whitelist` and `max-players` do not block Bedrock logins.",
			},
			{
				want: 'You want Paper with more settings',
				pick: '[Purpur](https://purpurmc.org/)',
				text: "Purpur is built on Paper and runs the same plugins. It adds many settings for how the game plays. If you don't change any, [it does the same as Paper](https://purpurmc.org/docs/purpur/faq/).",
			},
			{
				want: "You want Mojang's own server",
				pick: '[Vanilla](https://www.minecraft.net/download/server)',
				text: 'It has each new Minecraft version first. It runs data packs, but no plugins or mods.',
			},
		],
	},
	table: {
		title: 'Side by side',
		columns: ['Server', 'Plugins', 'Mods', 'Plays like vanilla', 'Minecraft 26.4.1', 'Needs Java', 'License'],
		rows: [
			['Vanilla', 'No', 'No', 'Yes', 'Yes', 'Java 25', "Mojang's EULA"],
			['Paper', 'Paper, Spigot and Bukkit', 'No', 'Mostly', 'Beta builds', 'Java 25', 'GPL-3.0'],
			['Purpur', 'The same as Paper', 'No', 'Mostly', 'Experimental builds', 'Java 25', "MIT, with Paper's GPL-3.0"],
			['Folia', 'Only those marked for Folia', 'No', 'Mostly', 'No, 26.3', 'Java 25', 'GPL-3.0'],
			['Fabric', 'No', 'Fabric', 'Yes, until a mod changes it', 'Yes', 'Java 25', 'Apache-2.0'],
			['NeoForge', 'No', 'NeoForge', 'Depends on the mods', 'Beta builds','Java 25', 'LGPL-2.1'],
			['Pumpkin', 'Its own, and some Paper plugins', 'No', 'Not finished', 'Yes', 'No', 'GPL-3.0'],
			['Basalt', 'Lua, Wasm, some Bukkit, Spigot and Paper plugins via Shim', 'Fabric, NeoForge, Forge (server mods)', 'Not finished', 'Yes', 'No', 'GPL-3.0'],
			['Calcite', 'Its own, native or Wasm', 'Ports, such as Create', 'Yes', 'Yes', 'No', 'MIT'],
		],
	},
	speed: {
		title: 'World generation speed',
		text: "New chunks a second in a vanilla world, on an {cpu} with {os}, the median of 3 runs. More is faster. Calcite ran Minecraft 26.4.1, Pumpkin 26.4 and the others 26.3. We ran these tests ourselves, and [the benchmarks page](/benchmarks) says how. We haven't compared how long a tick takes, so this doesn't say which server can hold the most players.",
		server: 'Server',
		threads: (n) => (n === 1 ? '1 thread' : `${n} threads`),
		c2me: 'Fabric with C2ME',
	},
	questions: {
		title: 'Questions',
		items: [
			{
				q: 'Can Calcite run Paper plugins?',
				a: "Not yet. We're making a converter for plugins made for Paper, Spigot and Bukkit, but it isn't out. If your server needs them today, use Paper. Calcite has [its own plugins](/plugins), which you install with `/plugin install`.",
			},
			{
				q: 'How do Calcite’s plugins differ from Paper’s?',
				a: 'Calcite’s plugins can add blocks, items and mobs of their own, and [replace vanilla’s combat, spawning, loot and trades](/docs/providers) as well as terrain and mob AI. All of that is in the plugin API, and a plugin made for 1.0 works in every 1.x. A Paper plugin that needs more than Paper’s API uses Minecraft’s internal code, and [Paper’s docs say](https://docs.papermc.io/paper/dev/internals/) that may break with a new Minecraft version. Calcite [swaps in a plugin’s new version while people play](/docs/reloading). [Paper’s docs say](https://docs.papermc.io/paper/reference/commands/) to restart the server instead. Paper has far more plugins to choose from.',
			},
			{
				q: 'Can a Minecraft server restart without kicking players?',
				a: 'Calcite can, on Linux and macOS. The new process takes over the connections, so players stay in the world and notice a short freeze. [It took 0.14 seconds](/docs/hosting#how-long-it-takes) with two players in a small world, and takes longer when there is more to save. [Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) can also keep players connected during restarts. A proxy such as [Velocity](https://papermc.io/software/velocity) can move players to another server while one restarts. The guide has [the steps for each](/docs/restart-without-kicking).',
			},
			{
				q: 'Can a server run the Create mod and plugins together?',
				a: "On Calcite, Create runs as a plugin beside the others: [Create Onward](/plugins/create), an unofficial port. Players need [its mod for Fabric](https://github.com/ellipog/create-onward/releases/latest). Create itself is a mod for NeoForge, where Paper plugins don't load. The guide has [the steps, and two other ways](/docs/create-server).",
			},
			{
				q: 'Can I move my world from vanilla or Paper to Calcite?',
				a: "Yes, and back again. Stop the server and make a backup first, then follow [the steps for moving a world](/docs/vanilla#moving-a-world). Paper's plugins and their data don't come along.",
			},
			{
				q: 'Which Minecraft servers run without Java?',
				a: 'Calcite (Calx), Pumpkin (Rust) and Basalt (C++). The other six on this page need Java 25 for Minecraft 26.1 and later.',
			},
			{
				q: 'Can one server run both Paper plugins and mods?',
				a: "[Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) can load some Paper plugins alongside Fabric, NeoForge and Forge server mods. Check each plugin and mod before switching. Paper doesn't load mods, and Fabric and NeoForge don't load Paper plugins. [Arclight](https://github.com/IzzelAliz/Arclight) is a separate project that adds Bukkit's plugin support to mod loaders. Check that it has your Minecraft version.",
			},
			{
				q: 'Can Bedrock players join?',
				a: "Yes, with a plugin: [Geyser](https://geysermc.org/) on Paper and [Bedrock Bridge](/plugins/bedrock) on Calcite. Bedrock Bridge needs Java 21, and you have to turn off the restarts that keep players connected. [Pumpkin](https://pumpkinmc.org/) lets them join without a plugin, but its site says it isn't finished. [Basalt](https://basaltmc.org/docs/server/compatibility) supports Bedrock directly, but does not verify Bedrock identities. `/ban`, `/whitelist` and `max-players` do not block Bedrock logins.",
			},
		],
	},
};

const DICTS: Record<Locale, CompareDict> = {
	en: COMPARE_EN,
	zh: COMPARE_ZH,
	ja: COMPARE_JA,
	es: COMPARE_ES,
	pt: COMPARE_PT,
	nb: COMPARE_NB,
	sv: COMPARE_SV,
	de: COMPARE_DE,
	pl: COMPARE_PL,
	ru: COMPARE_RU,
};

export const getCompareDict = (locale: Locale): CompareDict => DICTS[locale];
