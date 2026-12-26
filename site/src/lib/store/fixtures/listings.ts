// What a fake directory service's /api/v1 sends for the sample catalogue in ./index.ts: each
// release as a LISTING, and the featured shelves. The accounts, addresses and counts are made up.

import type { ApiListing, Image, Shelf } from '../listing';
import { INDEX } from './index';

const TOP = { en: 'Top this month', zh: '本月热门', ja: '今月のトップ', es: 'Lo más descargado del mes', pt: 'Mais baixados do mês', nb: 'Mest lastet ned denne måneden', sv: 'Mest nedladdade den här månaden', de: 'Top-Downloads des Monats', pl: 'Najczęściej pobierane w tym miesiącu' };
const PICKS = { en: 'Elliot’s picks', zh: 'Elliot 精选', ja: 'Elliot のおすすめ', es: 'Selección de Elliot', pt: 'Escolhas do Elliot', nb: 'Elliots favoritter', sv: 'Elliots favoriter', de: 'Elliots Empfehlungen', pl: 'Elliot poleca' };

export const SHELVES: Shelf[] = [
	{ id: 'plugins-top', tab: 'plugins', title: TOP, ranked: true, items: ['whalefall', 'pillowferry', 'snailpress', 'puddleswap', 'cloudcustoms'] },
	{ id: 'plugins-picks', tab: 'plugins', title: PICKS, ranked: false, items: ['snailpress', 'cloudcustoms', 'benchgossip', 'pulseplum', 'hedgejury'] },
	{ id: 'ports-top', tab: 'ports', title: TOP, ranked: true, items: ['frostfolio', 'napline', 'brothclock', 'sparetuesday'] },
	{ id: 'ports-picks', tab: 'ports', title: PICKS, ranked: false, items: ['brothclock', 'frostfolio', 'sparetuesday'] },
];

/** When the index was signed: what the listings are as of. */
export const AS_OF = INDEX.issued;
export const MEDIA_HOST = 'https://media.example.invalid/';

const DAY = 86400;
const hash = (id: string) => [...id].reduce((n, c) => (31 * n + c.charCodeAt(0)) >>> 0, 7);
const DESCRIBED = 'pillowferry';
const image = (name: string, width: number, height: number, alt = ''): Image => ({ url: `${MEDIA_HOST}media/${name}.png`, alt, width, height });

/** Every release, newest publication first: release N of the index was published N days before
 *  it was signed, counting back from the newest. */
export const RELEASES: ApiListing[] = [...INDEX.releases]
	.sort((a, b) => b.order - a.order)
	.map(({ order, entry }) => {
		const id = entry.approval.id;
		const shots = id.length % 3;
		return {
			id,
			entry,
			publisher: { provider: 'github', account_id: String(10000 + id.length * 97) },
			order,
			published: { [entry.approval.version]: AS_OF - (INDEX.sequence - order) * DAY },
			icon: id.length % 2 ? image(`${id}-icon`, 512, 512) : null,
			gallery: Array.from({ length: shots }, (_, n) => image(`${id}-${n}`, 1920, 1080, `${entry.name} screenshot ${n + 1}`)),
			video: null,
			description: id === DESCRIBED ? `# ${entry.name}\n\nRun \`/ferry\` to carry a pillow.\n` : null,
			commands: id === DESCRIBED ? ['/ferry', '/ferry list'] : [],
			trailer: id === DESCRIBED ? 'https://example.invalid/pillowferry/video' : null,
			downloads: hash(id) % 90000,
			trend: hash(`${id}-trend`) % 9000,
		};
	});

/** One ID's releases, as /api/v1/listings/<id> sends them. */
export const releasesOf = (id: string) => RELEASES.filter((r) => r.id === id);

/** Each ID's newest release, in ID order, as /api/v1/listings sends them: without descriptions. */
export const NEWEST: ApiListing[] = [...new Map([...RELEASES].reverse().map((r) => [r.id, { ...r, description: null }])).values()].sort((a, b) => a.id.localeCompare(b.id));
