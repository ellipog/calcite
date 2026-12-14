// What the store shows that the signed index doesn't carry, behind this one module until the
// directory service's API exists (slice D, CAL-1870). Everything comes from the fixture beside it.
//
// `directory` matches the [directory] table of plugin.toml (CAL-1927) by name and limits. Every
// other field is provisional: its shape is a stand-in for the card named beside it, and
// PROVISIONAL lists them all. Like the index, all of it is publisher text: the pages render it as
// text, never as HTML, and link https addresses only.

import type { Locale } from '@/lib/i18n/config';
import { AS_OF, CATEGORIES, LISTINGS, SHELVES } from './fixtures/listings';
import type { Media } from './media';

export const SUMMARY_MAX = 256;
export const TAGS_MAX = 5;
/** A tag: lowercase letters, digits and hyphens, 1 to 24 bytes. */
export const TAG = /^[a-z0-9-]{1,24}$/;
/** Provisional cap on a description's length, in characters. */
export const DESCRIPTION_MAX = 20000;

/** The [directory] table (CAL-1927). */
export interface DirectoryTable {
	/** 1 to SUMMARY_MAX characters. */
	summary: string;
	/** A category ID. The list isn't final, so categories are data (CATEGORIES), never code. */
	category: string;
	/** At most TAGS_MAX, each matching TAG. */
	tags?: string[];
	/** https only. */
	homepage?: string;
	source?: string;
	issues?: string;
}

/** The built-in banner art a listing without screenshots shows. */
export const BANNER_ART = ['Summit', 'Mesa', 'Pines', 'Moonrise', 'Orchard', 'Aurora', 'Seabreeze', 'Dunes', 'Embers', 'Cobalt'] as const;
export type BannerArt = (typeof BANNER_ART)[number];

export interface Listing {
	/** The approval ID the listing belongs to. */
	id: string;
	directory: DirectoryTable;
	/** Provisional. Markdown in the site's subset, at most DESCRIPTION_MAX characters. Raw HTML
	 *  stays text, and it has no images or embeds, so a description can't load anything. */
	description: string;
	/** Provisional (CAL-1930): the publishing account, not a bare name. */
	publisher: { provider: 'github'; account_id: number; display_name: string };
	/** Provisional (CAL-1954). */
	icon?: Media;
	gallery: { media: Media; alt: string }[];
	trailer?: Media;
	/** Provisional (CAL-1954): the built-in art shown when there are no screenshots. */
	banner: BannerArt;
	/** Provisional (CAL-1957): downloads per day, totals only, oldest first, ending today. */
	downloads: number[];
	/** Provisional: when each published version was approved, and its notes. */
	releases: Record<string, { published: string; notes?: string }>;
	/** Provisional: the plugin's own license as an SPDX expression. A port's is in its index entry. */
	license?: string;
	/** Provisional: the commands it adds, as typed in chat. */
	commands?: string[];
}

/** Provisional (CAL-1955): a featured list an admin sets, titled in every language. */
export interface Shelf {
	id: string;
	tab: 'plugins' | 'ports';
	title: Record<Locale, string>;
	/** Approval IDs, in order. */
	items: string[];
	/** Whether the list is ranked, which numbers its entries. */
	ranked: boolean;
}

/** A category: its ID, as listings name it, and its name in every language. */
export interface Category {
	id: string;
	name: Record<Locale, string>;
}

/** Every field above that the [directory] table doesn't define, and the card it waits on. */
export const PROVISIONAL = [
	['description', 'slice D'],
	['publisher.provider, publisher.account_id, publisher.display_name', 'CAL-1930'],
	['icon, gallery, trailer, banner (media by sha256, type, size)', 'CAL-1954'],
	['gallery[].alt (publisher text in the listing language)', 'CAL-1954'],
	['downloads (per-day totals)', 'CAL-1957'],
	['shelves (id, tab, title in five languages, items, ranked)', 'CAL-1955'],
	['category names in five languages', 'CAL-1927'],
	['releases[version].published, releases[version].notes', 'slice D'],
	['license', 'slice D'],
	['commands', 'slice D'],
	['install command', 'slice D'],
	['as of: the date the response is from, which downloads end on and release ages count from', 'slice D'],
] as const;

/** What's wrong with a listing against the limits above, or nothing. */
export function problems(l: Listing): string[] {
	const out: string[] = [];
	const d = l.directory;
	if (d.summary.length < 1 || d.summary.length > SUMMARY_MAX) out.push('summary length');
	if (!CATEGORIES.some((c) => c.id === d.category)) out.push(`unknown category ${d.category}`);
	if ((d.tags?.length ?? 0) > TAGS_MAX) out.push('too many tags');
	for (const t of d.tags ?? []) if (!TAG.test(t) || new TextEncoder().encode(t).length > 24) out.push(`bad tag ${t}`);
	for (const key of ['homepage', 'source', 'issues'] as const) {
		const v = d[key];
		if (v !== undefined && !v.startsWith('https://')) out.push(`${key} not https`);
	}
	if (l.description.length > DESCRIPTION_MAX) out.push('description too long');
	return out;
}

export const listingOf = (id: string): Listing | undefined => LISTINGS.find((l) => l.id === id);
export const shelves = (tab: Shelf['tab']): Shelf[] => SHELVES.filter((s) => s.tab === tab);
export const categories = (): Category[] => CATEGORIES;
export const allListings = (): Listing[] => LISTINGS;
/** Provisional: the day the data is as of, YYYY-MM-DD. */
export const asOf = (): string => AS_OF;
