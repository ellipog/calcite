// The store's view of each project: its releases from the directory, newest first, with what its
// pages show from the newest.

import type { Locale } from '@/lib/i18n/config';
import type { Tab } from './config';
import type { Entry } from './directory';
import { listingOf, type ApiListing, type Listing } from './listing';
import { directoryText } from './safe';

export interface ProjectRelease {
	version: string;
	/** YYYY-MM-DD, or empty when the directory didn't say. */
	published: string;
	notes?: string;
	entry: Entry;
}

export interface Project {
	id: string;
	name: string;
	tab: Tab;
	/** Newest publication first. */
	releases: ProjectRelease[];
	listing: Listing;
	/** Every download of every release the directory counted. */
	downloads: number;
	/** The directory's trend score: higher is rising faster. */
	trend: number;
}

export function bundleUrl(release: ProjectRelease): string | null {
	const digest = release.entry.approval.sha256;
	return release.published && typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest)
		? `https://plugins.calcitemc.com/blobs/${digest}.calcite`
		: null;
}

/** Unix seconds as the YYYY-MM-DD day the store shows, in UTC. */
export const ymd = (seconds: number) => new Date(Math.floor(seconds) * 1000).toISOString().slice(0, 10);

/** A project from its releases, newest first. A port's newest release puts it under Mod Ports. */
export function projectOf(releases: ApiListing[], locale: Locale = 'en'): Project {
	const latest = releases[0];
	return {
		id: latest.id,
		name: directoryText(latest.translations?.[locale]?.name ?? latest.entry.name),
		tab: latest.entry.port ? 'ports' : 'plugins',
		releases: releases.map(({ entry, published }) => {
			const version = entry.approval.version;
			const at = published[version];
			return { version, published: at ? ymd(at) : '', ...(entry.notes ? { notes: entry.notes } : {}), entry };
		}),
		listing: listingOf(latest, locale),
		downloads: latest.downloads,
		trend: latest.trend,
	};
}

/** Each ID's newest release as a project, by tab, in the order given. */
export function catalogueOf(listings: ApiListing[], locale: Locale = 'en'): Record<Tab, Project[]> {
	const out: Record<Tab, Project[]> = { plugins: [], ports: [] };
	const seen = new Set<string>();
	for (const l of listings) {
		if (seen.has(l.id)) continue;
		seen.add(l.id);
		const p = projectOf([l], locale);
		out[p.tab].push(p);
	}
	return out;
}
