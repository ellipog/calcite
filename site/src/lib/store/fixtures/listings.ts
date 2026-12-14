// The store's listings for the sample catalogue in ./index.ts, from the design prototype's invented
// data. Media are drawn by scripts/store-fixtures.calx and named in ./media.json.

import type { Category, Listing, Shelf } from '../listing';
import { media } from '../media';

export const CATEGORIES: Category[] = [
	{ id: 'teleport', name: { en: 'Teleport', zh: '传送', ja: 'テレポート', es: 'Teletransporte', pt: 'Teletransporte' } },
	{ id: 'chat', name: { en: 'Chat', zh: '聊天', ja: 'チャット', es: 'Chat', pt: 'Chat' } },
	{ id: 'gameplay', name: { en: 'Gameplay', zh: '玩法', ja: 'ゲームプレイ', es: 'Jugabilidad', pt: 'Jogabilidade' } },
	{ id: 'protection', name: { en: 'Protection', zh: '保护', ja: '保護', es: 'Protección', pt: 'Proteção' } },
	{ id: 'world', name: { en: 'World', zh: '世界', ja: 'ワールド', es: 'Mundo', pt: 'Mundo' } },
	{ id: 'admin', name: { en: 'Admin', zh: '管理', ja: '管理', es: 'Administración', pt: 'Administração' } },
	{ id: 'integrations', name: { en: 'Integrations', zh: '集成', ja: '連携', es: 'Integraciones', pt: 'Integrações' } },
	{ id: 'libraries', name: { en: 'Libraries', zh: '库', ja: 'ライブラリ', es: 'Bibliotecas', pt: 'Bibliotecas' } },
	{ id: 'food', name: { en: 'Food', zh: '食物', ja: '食べ物', es: 'Comida', pt: 'Comida' } },
	{ id: 'travel', name: { en: 'Travel', zh: '旅行', ja: '旅行', es: 'Viajes', pt: 'Viagens' } },
];

const TOP = { en: 'Top this month', zh: '本月热门', ja: '今月のトップ', es: 'Lo más descargado del mes', pt: 'Mais baixados do mês' };
const PICKS = { en: 'Elliot’s picks', zh: 'Elliot 精选', ja: 'Elliot のおすすめ', es: 'Selección de Elliot', pt: 'Escolhas do Elliot' };

export const SHELVES: Shelf[] = [
	{ id: 'plugins-top', tab: 'plugins', title: TOP, ranked: true, items: ['whalefall', 'pillowferry', 'snailpress', 'puddleswap', 'cloudcustoms'] },
	{ id: 'plugins-picks', tab: 'plugins', title: PICKS, ranked: false, items: ['snailpress', 'cloudcustoms', 'benchgossip', 'pulseplum', 'hedgejury'] },
	{ id: 'ports-top', tab: 'ports', title: TOP, ranked: true, items: ['frostfolio', 'napline', 'brothclock', 'sparetuesday'] },
	{ id: 'ports-picks', tab: 'ports', title: PICKS, ranked: false, items: ['brothclock', 'frostfolio', 'sparetuesday'] },
];

const SHOTS = {
	pines: 'Pine ridges under a noon sun',
	summit: 'Mountain peaks above the clouds',
	orchard: 'Pink hills at dusk',
	moonrise: 'A valley under a rising moon',
	dunes: 'Dunes in the evening',
	embers: 'Red peaks at night',
	mesa: 'Mesas under an orange sky',
	aurora: 'Hills under a night sky',
	seabreeze: 'Hills by the sea',
	cobalt: 'Blue peaks in daylight',
};
const shots = (...names: (keyof typeof SHOTS)[]) => names.map((n) => ({ media: media(`shot/${n}`), alt: SHOTS[n] }));

/** Daily totals ending today: the last seven days as given, the week before spread over its days,
 *  and the rest of `total` spread over the 30 days before that. */
function daily(total: number, [previous, ...week]: number[]): number[] {
	const before = Math.max(0, total - previous - week.reduce((a, b) => a + b, 0));
	const old = Array.from({ length: 30 }, (_, i) => Math.floor(before / 30) + (i < before % 30 ? 1 : 0));
	const last = Array.from({ length: 7 }, (_, i) => Math.floor(previous / 7) + (i < previous % 7 ? 1 : 0));
	return [...old, ...last, ...week];
}

const thimble = { provider: 'github', account_id: 51824093, display_name: 'Thimble Tram' } as const;
const felt = { provider: 'github', account_id: 60417722, display_name: 'Felt Parliament' } as const;
const nimbus = { provider: 'github', account_id: 73100548, display_name: 'Nimbus Dept.' } as const;
const ink = { provider: 'github', account_id: 44982617, display_name: 'Ink & Antler' } as const;
const fern = { provider: 'github', account_id: 38870251, display_name: 'Fern Clerk' } as const;
const kite = { provider: 'github', account_id: 92033164, display_name: 'Kitewharf' } as const;
const crease = { provider: 'github', account_id: 81526630, display_name: 'Creaseworks' } as const;
const copper = { provider: 'github', account_id: 67794410, display_name: 'Copper Crumb' } as const;

const repo = (name: string) => ({ source: `https://example.invalid/${name}`, issues: `https://example.invalid/${name}/issues` });

export const LISTINGS: Listing[] = [
	{
		id: 'pillowferry',
		directory: { summary: 'Fall asleep with a ticket under your pillow. Wake up at a distant inn.', category: 'teleport', tags: ['travel', 'inns', 'commands'], ...repo('pillowferry') },
		description: [
			'Hang a bell above a spare bed and run `/inn name Orchard`. Ring it with a piece of paper to print a **one-way ticket**.',
			'## Night crossings',
			'Sleep with a ticket in your offhand to board the ferry. If every bed at the other end is taken, you keep your ticket.',
			'| Setting | Default |\n| --- | ---: |\n| Guests per crossing | 3 |\n| Departure | Midnight |',
			'### Example timetable',
			'```toml\nguests = 3\ndeparture = "midnight"\n```',
		].join('\n\n'),
		publisher: thimble,
		icon: media('icon/pillowferry'),
		gallery: shots('pines', 'orchard', 'seabreeze', 'moonrise'),
		banner: 'Pines',
		downloads: daily(24512, [740, 107, 92, 110, 108, 96, 104, 114]),
		releases: {
			'1.2.0': { published: '2026-12-02', notes: 'Refund tickets when an inn is full.' },
			'1.1.0': { published: '2026-11-18', notes: 'Departure bells now ring twice before midnight.' },
			'1.0.0': { published: '2026-11-03', notes: 'First overnight crossings.' },
		},
		license: 'MIT',
		commands: ['/inn name <name>', '/inn departures', '/inn close'],
	},
	{
		id: 'mothmail',
		directory: { summary: 'Send a whisper by moth. It waits in the nearest lantern until dusk.', category: 'chat', tags: ['mail', 'lanterns', 'multiplayer'], ...repo('mothmail') },
		description: [
			'Name a lantern after a friend and whisper into it. At sunset a moth carries your note to the lamp closest to them.',
			'Miss a delivery? Look for a pair of wings circling the flame. Extinguish the lamp to read the note in private.',
		].join('\n\n'),
		publisher: thimble,
		icon: media('icon/mothmail'),
		gallery: shots('moonrise', 'aurora'),
		banner: 'Pines',
		downloads: daily(9600, [303, 48, 51, 40, 47, 41, 45, 55]),
		releases: {
			'1.0.1': { published: '2026-11-27', notes: 'Moths can find hanging lanterns under bridges.' },
			'1.0.0': { published: '2026-11-10', notes: 'First dusk delivery.' },
		},
		license: 'MIT',
		commands: ['/moth <player> <message>', '/moth recall'],
	},
	{
		id: 'pulseplum',
		directory: { summary: 'Plant a spare heart. The fruit beats faster when its grower is in trouble.', category: 'gameplay', tags: ['farming', 'healing', 'survival'], ...repo('pulseplum') },
		description: [
			'Give up one heart at a sapling to grow a pulseplum tree. Its branches keep time with your heartbeat, even across dimensions.',
			'Anyone can pick the fruit. Eating it returns the heart to the grower, not the person who took a bite.',
		].join('\n\n'),
		publisher: thimble,
		icon: media('icon/pulseplum'),
		gallery: shots('orchard', 'pines'),
		banner: 'Pines',
		downloads: daily(5221, [163, 20, 26, 24, 22, 29, 27, 480]),
		releases: { '0.9.0': { published: '2026-12-06', notes: 'Fallen fruit keeps its pulse until sunrise.' } },
		license: 'MIT',
	},
	{
		id: 'puddleswap',
		directory: { summary: 'Jump into two puddles at the same time to trade places in the rain.', category: 'teleport', tags: ['multiplayer', 'commands', 'travel'], ...repo('puddleswap') },
		description: [
			'Stand in shallow water and use `/splash Pip`. Your puddles mirror each other until the rain stops.',
			'## Timing the jump',
			'Jump on the third ripple. If only one player jumps, both get wet and nobody moves.',
		].join('\n\n'),
		publisher: thimble,
		icon: media('icon/puddleswap'),
		gallery: shots('seabreeze', 'summit', 'aurora'),
		banner: 'Pines',
		downloads: daily(14854, [420, 63, 70, 78, 81, 85, 89, 95]),
		releases: { '1.0.0': { published: '2026-11-30', notes: 'Rain crossings between paired puddles.' } },
		license: 'MIT',
		commands: ['/splash <player>', '/splash accept', '/splash cancel'],
	},
	{
		id: 'cloudcustoms',
		directory: { summary: 'Intercept lost luggage from passing clouds and track down its owners.', category: 'gameplay', tags: ['loot', 'events', 'villagers'], ...repo('cloudcustoms') },
		description: [
			'A suitcase lands whenever a cloud crosses the town bell. Inside is a packing list, a curious souvenir and half a return address.',
			'Match the contents to a villager before the next storm. They will stamp your passport and let you keep the souvenir.',
		].join('\n\n'),
		publisher: thimble,
		icon: media('icon/cloudcustoms'),
		gallery: shots('dunes', 'summit', 'mesa', 'seabreeze'),
		banner: 'Pines',
		downloads: daily(7302, [154, 32, 44, 59, 72, 97, 108, 117]),
		releases: {
			'0.4.2': { published: '2026-12-09', notes: 'Suitcases float until customs opens.' },
			'0.4.0': { published: '2026-11-21', notes: 'Adds eight new passport stamps.' },
		},
		license: 'MIT',
		commands: ['/baggage arrivals'],
	},
	{
		id: 'hatsenate',
		directory: { summary: 'Elect a mayor by passing a very tall hat around town.', category: 'admin', tags: ['permissions', 'voting', 'roleplay'], ...repo('hatsenate') },
		description: [
			'Each player who wears the hat can nominate a neighbour. At noon the hat lands on the winner and grants them the town keys.',
			'Choose which permissions come with the hat and how many sunsets a term lasts. The keys expire when the hat comes off.',
		].join('\n\n'),
		publisher: felt,
		icon: media('icon/hatsenate'),
		gallery: [],
		banner: 'Summit',
		downloads: daily(6503, [98, 14, 15, 20, 21, 26, 25, 32]),
		releases: {
			'2.3.0': { published: '2026-12-10', notes: 'Ties now go to the shorter candidate.' },
			'2.2.1': { published: '2026-11-25', notes: 'Adds a velvet winter hat.' },
		},
		license: 'Apache-2.0',
		commands: ['/brim nominate <player>', '/brim tally'],
	},
	{
		id: 'stormsocket',
		directory: { summary: 'Turn a server storm into a light show on your desk.', category: 'integrations', tags: ['lighting', 'weather', 'web'], ...repo('stormsocket') },
		description: [
			'Pair a glass lightning rod with a lamp on your local network. Each strike sends the lamp a colour sampled from the sky.',
			'Copper rods pick up distant storms. Amethyst rods only listen to the chunk directly overhead.',
		].join('\n\n'),
		publisher: nimbus,
		icon: media('icon/stormsocket'),
		gallery: [],
		banner: 'Cobalt',
		downloads: daily(3800, [124, 18, 15, 21, 24, 19, 20, 18]),
		releases: { '1.4.0': { published: '2026-12-08', notes: 'Pairs two lamps with opposite sides of the sky.' } },
		license: 'MIT',
		commands: ['/stormsocket pair', '/stormsocket quiet'],
	},
	{
		id: 'snailpress',
		directory: { summary: 'A team of snails prints your world map, one slime trail at a time.', category: 'world', tags: ['maps', 'snails', 'web'], ...repo('snailpress'), homepage: 'https://example.invalid/snailpress/atlas' },
		description: [
			'Place a lettuce leaf on a cartography table to hire your **first survey snail**. The web map fills in only where a snail has crawled.',
			'## Survey routes',
			'- Lay a trail of leaves to steer the crew.\n- Use `/snail edition` to print a dated copy.\n- Leave an empty boat by the water for river crossings.',
		].join('\n\n'),
		publisher: ink,
		icon: media('icon/snailpress'),
		gallery: shots('summit', 'pines', 'seabreeze', 'dunes'),
		banner: 'Pines',
		downloads: daily(18327, [390, 64, 70, 103, 124, 147, 150, 156]),
		releases: { '0.7.0': { published: '2026-12-11', notes: 'Survey snails can cross rivers by boat.' } },
		license: 'GPL-3.0',
		commands: ['/snail edition', '/snail roster'],
	},
	{
		id: 'hedgejury',
		directory: { summary: 'Grow a living fence that votes on who can enter your garden.', category: 'protection', tags: ['gardens', 'anti-grief', 'permissions'], ...repo('hedgejury') },
		description: [
			'Plant three different shrubs around a gate. Each has a favourite offering and one vote on every visitor.',
			'A simple majority opens the gate. A unanimous vote gives the visitor permission to harvest until sundown.',
		].join('\n\n'),
		publisher: fern,
		icon: media('icon/hedgejury'),
		gallery: shots('pines', 'orchard'),
		banner: 'Pines',
		downloads: daily(11800, [307, 34, 41, 54, 58, 64, 75, 82]),
		releases: {
			'3.0.1': { published: '2026-12-07', notes: 'A leaf falling no longer resets a verdict.' },
			'3.0.0': { published: '2026-11-29', notes: 'Shrubs can abstain during winter.' },
		},
		license: 'MIT',
		commands: ['/hedge verdict', '/hedge guests'],
	},
	{
		id: 'whalefall',
		directory: { summary: 'Build on the backs of sleeping sky whales. Every spring they migrate.', category: 'world', tags: ['world-generation', 'sky-whales', 'seasons'], ...repo('whalefall') },
		description: [
			'Each floating island is a whale with a forest on its back. Listen for a low note beneath the soil three nights before the herd moves.',
			'Plant a brass bell on the shore to mark a stop. Calves follow the nearest adult, so two neighbouring villages may arrive together.',
		].join('\n\n'),
		publisher: kite,
		icon: media('icon/whalefall'),
		gallery: shots('summit', 'orchard', 'aurora', 'embers', 'seabreeze', 'dunes', 'pines'),
		banner: 'Pines',
		downloads: daily(6050, [490, 98, 110, 126, 130, 141, 144, 158]),
		releases: { '1.1.0': { published: '2026-12-04', notes: 'Calves now wait for the herd before migrating.' } },
		license: 'MIT',
	},
	{
		id: 'moonballot',
		directory: { summary: 'Let spectators vote on the shape of tonight’s moon.', category: 'integrations', tags: ['voting', 'streaming', 'events'], ...repo('moonballot') },
		description: [
			'Your stream poll opens at noon with three hand-cut silhouettes. Votes arrive through a webhook until the first star appears.',
			'If the poll ends in a tie, each half of the moon takes the shape of a different winner.',
		].join('\n\n'),
		publisher: nimbus,
		icon: media('icon/moonballot'),
		gallery: [],
		banner: 'Aurora',
		downloads: daily(1800, [73, 12, 10, 8, 9, 10, 8, 10]),
		releases: { '1.0.3': { published: '2026-11-19', notes: 'Adds a second set of silhouettes for tied votes.' } },
		license: 'MIT',
		commands: ['/moonpoll open', '/moonpoll results'],
	},
	{
		id: 'quartzchoir',
		directory: { summary: 'Lock a mountain vault with a chord that takes three players to sing.', category: 'protection', tags: ['vaults', 'music', 'multiplayer'], ...repo('quartzchoir') },
		description: [
			'Tune three quartz pillars with note blocks. Each guardian gets one part of a chord, recorded when you seal the vault.',
			'Play the three parts together to reveal the entrance. The doorway turns back to stone when the echo fades.',
		].join('\n\n'),
		publisher: kite,
		icon: media('icon/quartzchoir'),
		gallery: shots('summit', 'embers'),
		banner: 'Pines',
		downloads: daily(2339, [88, 13, 17, 22, 28, 33, 44, 42]),
		releases: { '0.5.0': { published: '2026-12-05', notes: 'Snow no longer muffles the high note.' } },
		license: 'LGPL-3.0',
	},
	{
		id: 'benchgossip',
		directory: { summary: 'Sit down to hear a secret left by the last person on the bench.', category: 'gameplay', tags: ['roleplay', 'furniture', 'social'], ...repo('benchgossip') },
		description: [
			'Sit beside an empty seat and whisper a rumour. The bench remembers it until a stranger sits down.',
			'Oak benches repeat the exact words. Birch benches swap one noun with a word from a nearby sign.',
		].join('\n\n'),
		publisher: fern,
		icon: media('icon/benchgossip'),
		gallery: shots('pines', 'dunes', 'orchard'),
		trailer: media('clip/bench'),
		banner: 'Pines',
		downloads: daily(3012, [96, 17, 19, 32, 41, 54, 59, 62]),
		releases: { '1.0.0': { published: '2026-11-14', notes: 'Oak and birch benches can keep secrets.' } },
		license: 'MIT',
		commands: ['/rumour <message>'],
	},
	{
		id: 'foldling',
		directory: { summary: 'A paper theatre library for tiny moving scenes inside books.', category: 'libraries', tags: ['models', 'books', 'developer-tools'], ...repo('foldling') },
		description: [
			'Plugins describe a scene as a stack of cutouts. Foldling folds the layers flat when a book closes and pops them back up on the same page.',
			'Each reader gets a separate stage, so turning a page never interrupts another player.',
		].join('\n\n'),
		publisher: crease,
		icon: media('icon/foldling'),
		gallery: [],
		banner: 'Mesa',
		downloads: daily(500, [11, 1, 2, 3, 4, 8, 9, 10]),
		releases: {
			'1.4.2': { published: '2026-12-03', notes: 'Paper scenery casts shadows on the next layer.' },
			'1.3.0': { published: '2026-11-12', notes: 'Adds accordion folds.' },
		},
		license: 'MIT',
	},
	{
		id: 'frostfolio',
		directory: { summary: 'Catch snowflakes in a book and replay the places they fell.', category: 'gameplay', tags: ['books', 'weather', 'collecting'], ...repo('frostfolio') },
		description: [
			'Hold an open journal under a snowfall. The first flake on each page unfolds into a miniature of the valley below it.',
			'Trade a page with a friend and the scene plays backwards, all the way up to the cloud.',
		].join('\n\n'),
		publisher: crease,
		icon: media('icon/frostfolio'),
		gallery: shots('summit', 'cobalt', 'aurora', 'orchard'),
		banner: 'Pines',
		downloads: daily(10671, [381, 61, 69, 71, 83, 92, 101, 110]),
		releases: {
			'2.0.1': { published: '2026-12-09', notes: 'Shared snow pages now work on NeoForge.' },
			'2.0.0': { published: '2026-12-06', notes: 'First edition of the snow journal.' },
		},
	},
	{
		id: 'brothclock',
		directory: { summary: 'Simmer a season in a soup pot and serve summer in December.', category: 'food', tags: ['cooking', 'farming', 'seasons'], ...repo('brothclock') },
		description: [
			'A pot left outside absorbs a little of the current season each day. Seal it with a pastry lid to save the weather for later.',
			'Serving a bowl changes the season around the table. A winter broth will even frost the windows.',
		].join('\n\n'),
		publisher: copper,
		icon: media('icon/brothclock'),
		gallery: shots('embers', 'dunes', 'mesa', 'orchard'),
		banner: 'Pines',
		downloads: daily(3934, [125, 16, 24, 33, 50, 67, 71, 79]),
		releases: { '4.2.0': { published: '2026-12-10', notes: 'Pastry lids keep the seasons from mixing in storage.' } },
	},
	{
		id: 'sparetuesday',
		directory: { summary: 'Slip an extra day into the week for village fairs and crop contests.', category: 'admin', tags: ['calendar', 'farming', 'events'], ...repo('sparetuesday') },
		description: [
			'Hang a second Tuesday on the town calendar. On the extra day, crops grow twice as fast and villagers set up market stalls.',
			'At midnight the date snaps back to Wednesday. Rent, deliveries and other weekly chores only run once.',
		].join('\n\n'),
		publisher: fern,
		icon: media('icon/sparetuesday'),
		gallery: shots('orchard', 'pines'),
		banner: 'Pines',
		downloads: daily(5100, [164, 32, 35, 32, 24, 22, 20, 21]),
		releases: { '1.1.0': { published: '2026-12-01', notes: 'Villagers now pack up their stalls at midnight.' } },
		commands: ['/tuesday insert', '/tuesday calendar'],
	},
	{
		id: 'napline',
		directory: { summary: 'Ride a railway that only exists while the conductor is asleep.', category: 'travel', tags: ['railways', 'dreams', 'travel'], ...repo('napline') },
		description: [
			'Put a bed in the station and ring the departure bell. As soon as the conductor falls asleep, a silver line connects every station in their dream.',
			'If the conductor wakes early, the train coasts to the nearest platform before the track disappears.',
		].join('\n\n'),
		publisher: crease,
		icon: media('icon/napline'),
		gallery: shots('moonrise', 'summit', 'cobalt'),
		banner: 'Pines',
		downloads: daily(6728, [297, 53, 58, 67, 66, 75, 79, 90]),
		releases: { '1.8.2': { published: '2026-12-06', notes: 'Trains coast to a stop when a dream ends early.' } },
	},
];

/** The day the fixture is as of: downloads end on it and release ages count from it. */
export const AS_OF = '2026-12-14';
