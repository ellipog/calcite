// The pages of the tools for people who run a server: the MOTD editor, the server.properties
// generator and the pregeneration calculator. The settings' own names are in client-*.ts, under
// `setup`, since the download page shows them too.

import type { TOOLS } from '@/lib/site';
import type { Locale } from './config';
import { TOOLS_DE } from './tools-de';
import { TOOLS_ES } from './tools-es';
import { TOOLS_JA } from './tools-ja';
import { TOOLS_NB } from './tools-nb';
import { TOOLS_PL } from './tools-pl';
import { TOOLS_PT } from './tools-pt';
import { TOOLS_RU } from './tools-ru';
import { TOOLS_SV } from './tools-sv';
import { TOOLS_ZH } from './tools-zh';

export type ToolId = keyof typeof TOOLS;

interface Page {
	title: string;
	/** The title in a browser's tab and in search results. */
	full: string;
	description: string;
}

export interface ToolsDict {
	/** `{file}` is a file's name. */
	save: string;
	/** Leads to the download page's setup with the same settings. */
	withCalcite: string;
	motd: Page & {
		/** Under the line to copy. */
		use: string;
	};
	properties: Page;
	pregen: Page & {
		area: string;
		radius: string;
		border: string;
		radiusBlocks: string;
		borderBlocks: string;
		threads: string;
		own: string;
		yours: string;
		chunks: string;
		time: string;
		/** `{cpu}` and `{os}` are the machine's. */
		timeNote: string;
		disk: string;
		/** `{version}` is the Calcite release whose files were measured. */
		diskNote: string;
		overworld: string;
		nether: string;
		end: string;
		commands: string;
	};
}

export const TOOLS_EN: ToolsDict = {
	save: 'Download {file}',
	withCalcite: 'Download Calcite with these settings',
	motd: {
		title: 'Minecraft MOTD editor',
		full: 'Minecraft MOTD editor with colors, formats and server icon',
		description: "Write a Minecraft server's MOTD with colors and formats, see it as the server list shows it, and make the 64 × 64 server icon. For any Java Edition server.",
		use: 'Replace the motd line in server.properties with this one, put server-icon.png in the same folder if you made one, and restart the server.',
	},
	properties: {
		title: 'server.properties generator',
		full: 'server.properties generator for Minecraft: Java Edition servers',
		description: 'Make a server.properties file for any Minecraft: Java Edition server: game mode, difficulty, world, whitelist, view distance and MOTD. Makes ops.json too.',
	},
	pregen: {
		title: 'Pregeneration calculator',
		full: 'Minecraft pregeneration calculator: chunks, time and disk space',
		description: 'How many chunks a radius or world border holds, how long they take to pregenerate, and how much disk space they need in each dimension.',
		area: 'Area',
		radius: 'Radius',
		border: 'World border',
		radiusBlocks: 'Radius in blocks',
		borderBlocks: 'World border in blocks, side to side',
		threads: 'Generator threads',
		own: 'Your own chunks per second',
		yours: 'Yours',
		chunks: 'Chunks',
		time: 'Time',
		timeNote: 'Speeds were measured in the Overworld on an {cpu} with {os}. Other processors, disks and players online change them.',
		disk: 'Disk space',
		diskNote: 'Measured on new worlds made by Calcite {version}. It grows as players build and explore.',
		overworld: 'Overworld',
		nether: 'Nether',
		end: 'End',
		commands: 'Commands',
	},
};

const DICTS: Record<Locale, ToolsDict> = {
	en: TOOLS_EN,
	zh: TOOLS_ZH,
	ja: TOOLS_JA,
	es: TOOLS_ES,
	pt: TOOLS_PT,
	nb: TOOLS_NB,
	sv: TOOLS_SV,
	de: TOOLS_DE,
	pl: TOOLS_PL,
	ru: TOOLS_RU,
};

export const getToolsDict = (locale: Locale): ToolsDict => DICTS[locale];
