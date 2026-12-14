// The store's view of each project: its index releases joined with its listing.

import type { Tab } from './config';
import { projects, type DirectoryIndex, type Entry } from './directory';
import { INDEX } from './fixtures/index';
import { listingOf, type Listing } from './listing';

export interface ProjectRelease {
	version: string;
	/** YYYY-MM-DD. */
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
	downloads: number;
	/** How fast downloads are rising, for the Trending order. */
	trend: number;
}

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

/** A score from the last fourteen days of totals: the week before, then each of the last seven. */
export function trend(daily: number[]): number {
	const days = daily.slice(-7);
	while (days.length < 7) days.unshift(0);
	const previous = sum(daily.slice(-14, -7));
	// Cap single-day outliers at twice the median, then give recent days more weight.
	const cap = Math.max(5, [...days].sort((a, b) => a - b)[3] * 2);
	const recent = days.reduce((total, n, i) => total + Math.min(n, cap) * (i + 1), 0) / 4;
	// A small prior and bounded lift keep a handful of first downloads from dominating.
	const lift = Math.log((recent + 70) / (previous + 70));
	return Math.log1p(recent) + Math.max(-1, Math.min(1, lift));
}

/** Each project in the index that has a listing, by tab. */
export function catalogue(index: DirectoryIndex = INDEX): Record<Tab, Project[]> {
	const out: Record<Tab, Project[]> = { plugins: [], ports: [] };
	for (const [id, releases] of projects(index)) {
		const listing = listingOf(id);
		if (!listing) continue;
		const latest = releases[0].entry;
		const tab: Tab = latest.port ? 'ports' : 'plugins';
		out[tab].push({
			id,
			name: latest.name,
			tab,
			releases: releases.map(({ entry }) => ({
				version: entry.approval.version,
				published: listing.releases[entry.approval.version]?.published ?? '',
				notes: listing.releases[entry.approval.version]?.notes,
				entry,
			})),
			listing,
			downloads: sum(listing.downloads),
			trend: trend(listing.downloads),
		});
	}
	return out;
}

export function findProject(tab: Tab, id: string): Project | undefined {
	return catalogue()[tab].find((p) => p.id === id);
}
