// Searching, filtering and ordering the browse page. Pure, so the page and the tests share it.

import type { Project } from './catalogue';
import { buildFor, loadedBadges, mcVersions, runsOn, type Badge, type Entry, type Target } from './directory';

export interface Filters {
	category?: string;
	tag?: string;
	mc?: string;
	trust?: Badge;
	target?: Target;
	saved?: boolean;
}
export type FacetKey = Exclude<keyof Filters, 'saved'>;
export const FACETS: FacetKey[] = ['category', 'tag', 'mc', 'trust', 'target'];

export type Sort = 'auto' | 'popular' | 'updated' | 'name';
export const SORTS: Sort[] = ['auto', 'popular', 'updated', 'name'];

/** The client a project's players need, from its latest release: `client:vanilla` when none. */
export function clientTags(p: Project): string[] {
	const rows = p.releases[0].entry.compatibility;
	return [...new Set(rows.map((c) => (c.players === 'no_client_install' ? 'client:vanilla' : `client:${c.players.loader}`)))];
}

/** The publisher's tags, then the clients its players need. */
export const tagsOf = (p: Project) => [...(p.listing.directory.tags ?? []), ...clientTags(p)];

/** `projects` with each of an event's `entries` also tagged `tag`, the event's title. */
export function withEvent(projects: Project[], entries: readonly string[], tag: string): Project[] {
	const set = new Set(entries);
	return projects.map((p) => {
		const d = p.listing.directory;
		return set.has(p.id) ? { ...p, listing: { ...p.listing, directory: { ...d, tags: [...(d.tags ?? []), tag] } } } : p;
	});
}

export function matches(p: Project, f: Filters, saved: ReadonlySet<string>): boolean {
	const latest = p.releases[0].entry;
	if (f.saved && !saved.has(p.id)) return false;
	if (f.category && p.listing.directory.category !== f.category) return false;
	if (f.tag && !tagsOf(p).includes(f.tag)) return false;
	if (f.mc && !mcVersions(latest).includes(f.mc)) return false;
	return loaded(latest, f.target).some((b) => b !== undefined && (!f.trust || f.trust === b));
}

// The badges of the builds servers on `target` load: a native build for its platform if there is
// one, else the WASM build. For `plugin.wasm`, the WASM build when some platform loads it.
function loaded(entry: Entry, target: Target | undefined): (Badge | undefined)[] {
	if (target === undefined) return loadedBadges(entry);
	if (target === 'plugin.wasm') return runsOn(entry, 'WASM Sandboxed').length > 0 ? ['WASM Sandboxed'] : [];
	return [buildFor(entry, target)];
}

export const normalize = (text: string) =>
	text
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim();

/** How well a project matches a normalized query, 0 for not at all. `words` gives the text a
 *  reader sees for its category and tags in their language. */
export function relevance(p: Project, query: string, words: (p: Project) => string[]): number {
	const names = [p.name, p.id].map(normalize);
	if (names.includes(query)) return 100;
	const people = p.releases[0].entry.port?.authors ?? [];
	const fields: [string[], number][] = [
		[names, 8],
		[people.map(normalize), 6],
		[words(p).map(normalize), 5],
		[[normalize(p.listing.directory.summary)], 2],
	];
	const terms = query.split(' ');
	let score = names.some((n) => n.startsWith(query)) ? 20 : 0;
	for (const term of terms) {
		const field = fields.find(([values]) => values.some((v) => v.includes(term)));
		if (!field) return 0;
		const [values, weight] = field;
		const exact = values.some((v) => v.split(' ').includes(term));
		score += (weight * (exact ? 2 : 1)) / terms.length;
	}
	return score;
}

const ORDER: Record<Exclude<Sort, 'auto'>, (a: Project, b: Project) => number> = {
	popular: (a, b) => b.downloads - a.downloads,
	updated: (a, b) => b.releases[0].published.localeCompare(a.releases[0].published),
	name: (a, b) => a.name.localeCompare(b.name),
};

/** The projects that match the query, in order: by relevance then trend for `auto`, else by
 *  `sort`. */
export function rank(list: Project[], text: string, sort: Sort, words: (p: Project) => string[]): Project[] {
	const query = normalize(text);
	const scores = new Map<Project, number>();
	if (query) for (const p of list) scores.set(p, relevance(p, query, words));
	const compare =
		sort === 'auto'
			? (a: Project, b: Project) => (scores.get(b) ?? 0) - (scores.get(a) ?? 0) || b.trend - a.trend || a.id.localeCompare(b.id)
			: ORDER[sort];
	return list.filter((p) => !query || scores.get(p)).sort(compare);
}
