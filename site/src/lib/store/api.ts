// The store's data, read on the server from the directory service's public API: every ID's
// newest release, one ID's releases, and the featured shelves. CALCITE_DIRECTORY_URL is the
// service's public address. Keep listings and publishers for REVALIDATE seconds. Only a live
// read can confirm a credit or make a profile public on the strength of that credit.

import { cache } from 'react';
import type { Locale } from '@/lib/i18n/config';
import { catalogueOf, projectOf, ymd, type Project } from './catalogue';
import { isAccount, publisherOf, sameAccount, type Publisher } from './creators';
import { apiListingOf, eventOf, PLUGIN_ID, shelfOf, type Account, type ApiListing, type Shelf, type StoreEvent } from './listing';

export const REVALIDATE = 60;
/** Pages of listings read at most, so a service that never ends its list can't hold a render. */
const PAGES_MAX = 1000;

/** Reads a path under /api/v1: its JSON, or null for a 404. */
export type Get = (path: string) => Promise<unknown>;

const directoryReply = cache(async (root: string, path: string, revalidate: number) => {
	for (let attempt = 0; ; attempt++) {
		let r: Response;
		try {
			r = await fetch(`${root}/api/v1${path}`, {
				headers: { accept: 'application/json' },
				next: { revalidate },
				signal: AbortSignal.timeout(3000),
			});
		} catch (error) {
			if (attempt === 0) continue;
			throw error;
		}
		if (attempt === 0 && [408, 502, 503, 504].includes(r.status)) {
			await r.body?.cancel();
			continue;
		}
		if (r.status === 404) return null;
		if (!r.ok) throw new Error(`directory ${path}: HTTP ${r.status}`);
		return r.json();
	}
});

export function directory(base: string | undefined = process.env.CALCITE_DIRECTORY_URL, revalidate = REVALIDATE): Get | null {
	const root = base?.trim().replace(/\/+$/, '');
	if (!root) return null;
	return (path) => directoryReply(root, path, revalidate);
}

/** Reuse reads within this render only. A credit may also be what makes a profile public. */
export const liveDirectory = () => directory(undefined, 0);

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const listed = (list: unknown[]) => list.map(apiListingOf).filter((l): l is ApiListing => l !== null);
/** The day the listings are as of: when the directory signed its index, else today. */
const dayOf = (asOf: unknown) => ymd(typeof asOf === 'number' && asOf > 0 ? asOf : Date.now() / 1000);

/** Every ID's newest release, across every page, and the day they are as of. */
export async function readListings(get: Get | null): Promise<{ asOf: string; listings: ApiListing[] }> {
	if (!get) return { asOf: dayOf(null), listings: [] };
	const listings: ApiListing[] = [];
	let asOf: unknown = null;
	let after: string | null = null;
	for (let page = 0; page < PAGES_MAX; page++) {
		const body = await get(after === null ? '/listings' : `/listings?after=${encodeURIComponent(after)}`);
		if (!isObject(body) || !Array.isArray(body.listings)) throw new Error('directory /listings: not a page of listings');
		if (page === 0) asOf = body.as_of;
		listings.push(...listed(body.listings));
		if (typeof body.next !== 'string' || body.next === after) break;
		after = body.next;
	}
	return { asOf: dayOf(asOf), listings };
}

/** One ID's releases, newest first, or null when it has none. */
export async function readReleases(get: Get | null, id: string): Promise<ApiListing[] | null> {
	if (!get || !PLUGIN_ID.test(id)) return null;
	const body = await get(`/listings/${id}`);
	if (!isObject(body) || !Array.isArray(body.releases)) return null;
	const releases = listed(body.releases).filter((r) => r.id === id);
	return releases.length ? releases : null;
}

export async function readShelves(get: Get | null): Promise<Shelf[]> {
	if (!get) return [];
	const body = await get('/featured');
	if (!isObject(body) || !Array.isArray(body.shelves)) return [];
	return body.shelves.map(shelfOf).filter((s): s is Shelf => s !== null);
}

export async function catalogue(get = directory(), locale?: Locale): Promise<{ asOf: string; projects: Project[] }> {
	const { asOf, listings } = await readListings(get);
	return { asOf, projects: catalogueOf(listings, locale) };
}

/** The project with `id`, with every release. */
export async function findProject(id: string, get = directory(), locale?: Locale): Promise<Project | undefined> {
	const releases = await readReleases(get, id);
	return releases ? projectOf(releases, locale) : undefined;
}

/** Credits belong to the current publisher. Never pair a cached project with a new owner's team. */
export async function findCoCreators(project: Project, get = liveDirectory()): Promise<Publisher[]> {
	const releases = await readReleases(get, project.id).catch(() => null);
	const latest = releases?.[0];
	if (!latest?.co_creators || !sameAccount(latest.publisher, project.listing.publisher)) return [];
	const profiles = await Promise.all(latest.co_creators.map((a) => readPublisher(get, a).catch(() => null)));
	return profiles.filter((p) => p !== null);
}

export const featured = (get = directory()): Promise<Shelf[]> => readShelves(get);

export async function readEvent(get: Get | null): Promise<StoreEvent | null> {
	if (!get) return null;
	const body = await get('/featured');
	return isObject(body) ? eventOf(body.event) : null;
}

/** The event on the UTC day `today`, from its first day to its last. */
export async function currentEvent(today = ymd(Date.now() / 1000), get = directory()): Promise<StoreEvent | null> {
	const e = await readEvent(get);
	return e && e.starts <= today && today <= e.ends ? e : null;
}

/** A publisher's public page, or null when the directory has none for them. */
export async function readPublisher(get: Get | null, a: Account): Promise<Publisher | null> {
	if (!get || !isAccount(a.provider, a.account_id)) return null;
	const p = publisherOf(await get(`/publishers/${a.provider}/${a.account_id}`));
	return p && sameAccount(p.account, a) ? p : null;
}

export const findPublisher = (a: Account, get = directory()) => readPublisher(get, a);
