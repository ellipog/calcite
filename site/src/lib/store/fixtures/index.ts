// A signed directory index in index-v1's shape, with the design prototype's invented catalogue.
// Hashes are made up from each ID and version, and the signatures are zeros, as in the schema's
// examples: nothing here was ever signed or approved.

import type { Capability, ClientMod, CompatibilityRow, DirectoryIndex, Entry, NativeBadge, PortInfo, Target } from '../directory';

function sha(s: string) {
	let out = '';
	let h = 2166136261 >>> 0;
	for (let round = 0; out.length < 64; round++) {
		for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
		h = Math.imul(h ^ round, 2246822507) >>> 0;
		out += h.toString(16).padStart(8, '0');
	}
	return out.slice(0, 64);
}

const PROTOCOL: Record<string, number> = { '26.4': 778, '26.3': 775 };
const ZERO = '0'.repeat(128);
const sign = (type: 'entry' | 'index') => ({ algorithm: 'Ed25519' as const, key_id: 'fixture', type, directory: 'fixture', hex: ZERO });

type Row = [mc: string, calcite: string, deps?: Record<string, string>, players?: ClientMod];
const rows = (list: Row[]): CompatibilityRow[] =>
	list.map(([mc, calcite, deps, players]) => ({
		mc_version: mc,
		protocol: PROTOCOL[mc],
		server: { calcite_version: calcite, dependencies: deps ?? {} },
		players: players ?? 'no_client_install',
	}));
const STD = rows([['26.4', '0.1.1'], ['26.4', '0.1.0'], ['26.3', '0.1.0']]);
const NEW = rows([['26.4', '0.1.1'], ['26.4', '0.1.0']]);
const NEWEST = rows([['26.4', '0.1.1']]);

type Targets = Entry['targets'];
const native = (badge: NativeBadge, ...keys: Exclude<Target, 'plugin.wasm'>[]): Targets => Object.fromEntries(keys.map((k) => [k, badge]));
const ALL_SAFE = native('Safe Native Calx', 'linux-x64', 'linux-arm64', 'windows-x64', 'windows-arm64', 'macos-arm64');
const WASM: Targets = { 'plugin.wasm': 'WASM Sandboxed' };
const BOTH: Targets = { ...ALL_SAFE, ...WASM };

interface Project {
	id: string;
	name: string;
	submission: Entry['submission'];
	capabilities: Capability[];
	port?: PortInfo;
	/** Oldest first: [version, publication order, size, targets, rows]. */
	releases: [string, number, number, Targets, CompatibilityRow[]][];
}

const fabric = (mod: string, version: string, loader: string, dependencies: Record<string, string> = {}): ClientMod => ({ mod, mod_version: version, loader: 'Fabric', loader_version: loader, dependencies });
const neoforge = (mod: string, version: string): ClientMod => ({ mod, mod_version: version, loader: 'NeoForge', loader_version: '26.4.12', dependencies: {} });

const PROJECTS: Project[] = [
	{
		id: 'pillowferry', name: 'Pillow Ferry', submission: 'byo_ci', capabilities: ['commands', 'events', 'persistence', 'world_write'],
		releases: [['1.0.0', 1, 371900, BOTH, rows([['26.3', '0.1.0']])], ['1.1.0', 7, 398100, BOTH, STD], ['1.2.0', 13, 412800, BOTH, STD]],
	},
	{
		id: 'mothmail', name: 'Mothmail', submission: 'manual', capabilities: ['events', 'commands', 'messaging', 'persistence'],
		releases: [['1.0.0', 3, 95100, WASM, STD], ['1.0.1', 11, 96400, WASM, STD]],
	},
	{ id: 'pulseplum', name: 'Pulseplum', submission: 'byo_ci', capabilities: ['events', 'persistence', 'world_write'], releases: [['0.9.0', 17, 288300, BOTH, NEW]] },
	{ id: 'puddleswap', name: 'Puddle Swap', submission: 'byo_ci', capabilities: ['events', 'commands', 'messaging', 'world_write'], releases: [['1.0.0', 12, 301700, BOTH, STD]] },
	{
		id: 'cloudcustoms', name: 'Cloud Customs', submission: 'byo_ci', capabilities: ['events', 'commands', 'world_write', 'messaging'],
		releases: [['0.4.0', 8, 349800, BOTH, NEW], ['0.4.2', 21, 356000, BOTH, NEW]],
	},
	{
		id: 'hatsenate', name: 'Hat Senate', submission: 'byo_ci', capabilities: ['commands', 'player_admin', 'sqlite', 'events'],
		releases: [['2.2.1', 9, 698000, BOTH, STD], ['2.3.0', 23, 702300, BOTH, STD]],
	},
	{
		id: 'stormsocket', name: 'Stormsocket', submission: 'manual', capabilities: ['events', 'commands', 'net_http', 'sockets'],
		releases: [['1.4.0', 20, 2104000, native('Trusted Native', 'linux-x64', 'linux-arm64', 'windows-x64', 'macos-arm64'), NEW]],
	},
	{
		id: 'snailpress', name: 'Snail Press', submission: 'byo_ci', capabilities: ['events', 'commands', 'files', 'persistence', 'sockets'],
		releases: [['0.7.0', 24, 5320000, native('Trusted Native', 'linux-x64', 'linux-arm64', 'windows-x64'), NEWEST]],
	},
	{
		id: 'hedgejury', name: 'Hedge Jury', submission: 'byo_ci', capabilities: ['events', 'commands', 'persistence', 'virtual'],
		releases: [['3.0.0', 10, 876500, BOTH, STD], ['3.0.1', 19, 880200, BOTH, STD]],
	},
	{ id: 'whalefall', name: 'Whalefall Skies', submission: 'byo_ci', capabilities: ['providers', 'persistence', 'world_write'], releases: [['1.1.0', 15, 1460000, ALL_SAFE, NEWEST]] },
	{
		id: 'moonballot', name: 'Moon Ballot', submission: 'manual', capabilities: ['events', 'commands', 'persistence', 'sockets', 'virtual'],
		releases: [['1.0.3', 6, 188400, WASM, rows([['26.4', '0.1.0'], ['26.3', '0.1.0']])]],
	},
	{ id: 'quartzchoir', name: 'Quartz Choir', submission: 'byo_ci', capabilities: ['events', 'persistence', 'world_write'], releases: [['0.5.0', 16, 640000, ALL_SAFE, NEW]] },
	{
		id: 'benchgossip', name: 'Bench Gossip', submission: 'manual', capabilities: ['events', 'commands', 'persistence', 'virtual'],
		releases: [['1.0.0', 5, 64200, WASM, rows([['26.3', '0.1.0']])]],
	},
	{
		id: 'foldling', name: 'Foldling', submission: 'byo_ci', capabilities: ['virtual', 'registries'],
		releases: [['1.3.0', 4, 498000, BOTH, rows([['26.3', '0.1.0']])], ['1.4.2', 14, 522000, BOTH, NEW]],
	},
	{
		id: 'frostfolio', name: 'Frostfolio', submission: 'byo_ci', capabilities: ['events', 'persistence', 'modded_clients'],
		port: {
			upstream: 'Frostfolio', project_page: 'https://example.invalid/frostfolio', authors: ['Flakebinder Guild'], maintainers: ['Creaseworks'],
			license_or_permission: 'CC BY-NC-SA 4.0', status: 'unofficial',
		},
		releases: [
			['2.0.0', 18, 960000, WASM, rows([['26.4', '0.1.0', { foldling: '^1.4' }, fabric('Frostfolio', '2.0.0', '0.20.1', { 'Fabric API': '0.169.4+26.4.1' })]])],
			[
				'2.0.1', 22, 1180000, BOTH,
				rows([
					['26.4', '0.1.1', { foldling: '^1.4' }, fabric('Frostfolio', '2.0.1', '0.20.1', { 'Fabric API': '0.169.4+26.4.1' })],
					['26.4', '0.1.1', { foldling: '^1.4' }, neoforge('Frostfolio', '2.0.1')],
				]),
			],
		],
	},
	{
		id: 'brothclock', name: 'Brothclock', submission: 'byo_ci', capabilities: ['events', 'world_write', 'persistence', 'registries', 'modded_clients'],
		port: {
			upstream: 'Brothclock', project_page: 'https://example.invalid/brothclock', authors: ['Copper Crumb'], maintainers: ['Copper Crumb', 'Mint Ladle'],
			license_or_permission: 'LGPL-3.0', status: 'confirmed_official',
		},
		releases: [
			[
				'4.2.0', 25, 3900000, BOTH,
				rows([
					['26.4', '0.1.1', { foldling: '^1.4' }, neoforge('Brothclock', '4.2.0')],
					['26.4', '0.1.1', { foldling: '^1.4' }, fabric('Brothclock', '4.2.0+fabric', '0.18.0', { 'Fabric API': '0.131.0' })],
				]),
			],
		],
	},
	{
		id: 'sparetuesday', name: 'Spare Tuesday', submission: 'manual', capabilities: ['commands', 'events', 'persistence', 'world_write'],
		port: {
			upstream: 'Spare Tuesday', project_page: 'https://example.invalid/spare-tuesday', authors: ['Week Eight Society'], maintainers: ['Fern Clerk'],
			license_or_permission: 'MIT', status: 'unofficial',
		},
		releases: [['1.1.0', 2, 210000, WASM, rows([['26.4', '0.1.1'], ['26.3', '0.1.0']])]],
	},
	{
		id: 'napline', name: 'Napline Express', submission: 'byo_ci', capabilities: ['events', 'providers', 'virtual'],
		port: {
			upstream: 'Napline Express', project_page: 'https://example.invalid/napline', authors: ['Doze & Co.'], maintainers: ['Creaseworks'],
			license_or_permission: 'LGPL-3.0-only', status: 'unofficial',
		},
		releases: [['1.8.2', 26, 940000, ALL_SAFE, NEWEST]],
	},
];

// Each project's [directory] table: its category, summary and tags.
const ABOUT: Record<string, [string, string, string[]]> = {
	pillowferry: ['utility', 'Fall asleep with a ticket under your pillow. Wake up at a distant inn.', ['travel', 'inns', 'commands']],
	mothmail: ['chat', 'Send a whisper by moth. It waits in the nearest lantern until dusk.', ['mail', 'lanterns', 'multiplayer']],
	pulseplum: ['gameplay', 'Plant a spare heart. The fruit beats faster when its grower is in trouble.', ['farming', 'healing', 'survival']],
	puddleswap: ['utility', 'Jump into two puddles at the same time to trade places in the rain.', ['multiplayer', 'commands', 'travel']],
	cloudcustoms: ['gameplay', 'Intercept lost luggage from passing clouds and track down its owners.', ['loot', 'events', 'villagers']],
	hatsenate: ['admin', 'Elect a mayor by passing a very tall hat around town.', ['permissions', 'voting', 'roleplay']],
	stormsocket: ['utility', 'Turn a server storm into a light show on your desk.', ['lighting', 'weather', 'web']],
	snailpress: ['world', 'A team of snails prints your world map, one slime trail at a time.', ['maps', 'snails', 'web']],
	hedgejury: ['protection', 'Grow a living fence that votes on who can enter your garden.', ['gardens', 'anti-grief', 'permissions']],
	whalefall: ['world', 'Build on the backs of sleeping sky whales. Every spring they migrate.', ['world-generation', 'sky-whales', 'seasons']],
	moonballot: ['utility', 'Let spectators vote on the shape of tonight’s moon.', ['voting', 'streaming', 'events']],
	quartzchoir: ['protection', 'Lock a mountain vault with a chord that takes three players to sing.', ['vaults', 'music', 'multiplayer']],
	benchgossip: ['gameplay', 'Sit down to hear a secret left by the last person on the bench.', ['roleplay', 'furniture', 'social']],
	foldling: ['library', 'A paper theatre library for tiny moving scenes inside books.', ['models', 'books', 'developer-tools']],
	frostfolio: ['gameplay', 'Catch snowflakes in a book and replay the places they fell.', ['books', 'weather', 'collecting']],
	brothclock: ['gameplay', 'Simmer a season in a soup pot and serve summer in December.', ['cooking', 'farming', 'seasons']],
	sparetuesday: ['admin', 'Slip an extra day into the week for village fairs and crop contests.', ['calendar', 'farming', 'events']],
	napline: ['utility', 'Ride a railway that only exists while the conductor is asleep.', ['railways', 'dreams', 'travel']],
};

function entry(p: Project, [version, , size, targets, compatibility]: Project['releases'][number]): Entry {
	return {
		schema_version: 1,
		free: true,
		approval: { decision: 'manually_approved', id: p.id, version, sha256: sha(`${p.id}@${version}`), size },
		name: p.name,
		summary: ABOUT[p.id][1],
		category: ABOUT[p.id][0],
		tags: ABOUT[p.id][2],
		links: { source: `https://example.invalid/${p.id}`, issues: `https://example.invalid/${p.id}/issues` },
		...(p.port ? {} : { license: 'MIT' }),
		notes: `Release ${version}.`,
		submission: p.submission,
		...(p.submission === 'byo_ci' ? { provenance_badge: 'Verified CI Build' as const } : {}),
		api_version: '1.0',
		targets,
		capabilities: p.capabilities,
		compatibility,
		...(p.port ? { port: p.port } : {}),
		signature: sign('entry'),
	};
}

export const INDEX: DirectoryIndex = {
	schema_version: 1,
	sequence: 27,
	issued: 1797206400,
	expires: 1797811200,
	releases: PROJECTS.flatMap((p) => p.releases.map((r) => ({ order: r[1], entry: entry(p, r) }))).sort((a, b) => a.order - b.order),
	withdrawn: [{ order: 27, id: 'pulseplum', version: '0.8.0', sha256: sha('pulseplum@0.8.0') }],
	signature: sign('index'),
};
