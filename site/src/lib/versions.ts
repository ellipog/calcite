// The page of each Minecraft version: which there are, what each says, and its file in the repo.

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_RELEASE_LINE, hasVersionPage, compareVersionsDesc, versionSupport } from '@/lib/downloads';
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n/config';
import { fetchMinecraftVersions, type MinecraftVersion } from '@/lib/releases';
import { localizedPath, read, ROOT } from '@/lib/repo';

export const versionPath = (version: string) => `/minecraft/${version}`;

export interface VersionPage extends MinecraftVersion {
	/** The newest Minecraft version Calcite has a build for. */
	newest: string;
	/** `lastStable` is an older version that Calcite's newest stable release still runs, and
	 *  `unknown` is that GitHub didn't say which builds there are. */
	support: 'current' | 'lastStable' | 'maintenance' | 'unsupported' | 'unknown';
	/** The other versions with a page, the newest first. */
	others: string[];
	/** The update channel a server has to be on to upgrade to this version, when only one has it. */
	channel?: 'nightly' | 'release';
}

/** The page of `version`, or null when there's none. */
export function versionPage(versions: MinecraftVersion[], version: string): VersionPage | null {
	const own = versions.find((v) => v.version === version);
	if (!own) return null;
	const newest = versions[0].version;
	const support = own.nightly || own.stable.length > 0 ? versionSupport(version, newest) : 'unknown';
	return {
		...own,
		newest,
		support: support === 'unsupported' && own.newestStable ? 'lastStable' : support,
		others: versions.map((v) => v.version).filter((v) => v !== version),
		channel: own.nightly && own.stable.length === 0 ? 'nightly' : !own.nightly && own.stable.length > 0 ? 'release' : undefined,
	};
}

/** The versions to list when GitHub doesn't say: the one this site was built for, without builds. */
const UNKNOWN: MinecraftVersion[] = [{ version: DEFAULT_RELEASE_LINE.version, nightly: null, stable: [], newestStable: false }];

export type Found = { page: VersionPage } | { moved: string } | null;

/** The page at `version`'s address. An older version without a build left moves to the newest one's
 *  page, and null is no such version. Throws when GitHub doesn't say, so that a search engine comes
 *  back later instead of dropping the page. */
export async function findVersion(version: string, formatDate?: (iso: string) => string): Promise<Found> {
	if (!hasVersionPage(version)) return null;
	const known = await fetchMinecraftVersions(formatDate);
	const versions = known?.versions ?? UNKNOWN;
	const page = versionPage(versions, version);
	if (page) return { page };
	if (!known?.complete) throw new Error(`GitHub didn't say which builds there are for Minecraft ${version}`);
	return versions.length > 0 && compareVersionsDesc(version, versions[0].version) > 0 ? { moved: versions[0].version } : null;
}

/** Each version's page for the sitemap, with when its newest build came out. */
export async function versionPages(): Promise<[path: string, at?: string][]> {
	return ((await fetchMinecraftVersions())?.versions ?? UNKNOWN).map(({ version, nightly, stable }) => {
		const built = [nightly, ...stable].flatMap((b) => (b ? [b.nightly?.built || b.publishedAt] : [])).sort();
		return [versionPath(version), built.at(-1)];
	});
}

export interface Notes {
	/** The file they're from: the translation, or the English one where there isn't one. */
	path: string;
	english: boolean;
	sections: { title: string; body: string }[];
}

/** What docs/versions/<version>.md says, or null without that file. */
export function versionNotes(version: string, locale: Locale = DEFAULT_LOCALE): Notes | null {
	const file = `docs/versions/${version}.md`;
	if (!hasVersionPage(version) || !existsSync(join(ROOT, file))) return null;
	const path = localizedPath(file, locale);
	return { path, english: path === file, sections: noteSections(read(path)) };
}

/** A version's file as its sections, each a second-level heading and what's under it. */
export function noteSections(text: string): Notes['sections'] {
	return text.split(/^## /m).slice(1).map((part) => {
		const end = part.indexOf('\n');
		return { title: part.slice(0, end < 0 ? undefined : end).replace(/\s*\{#[^}]*\}\s*$/, '').trim(), body: end < 0 ? '' : part.slice(end).trim() };
	});
}
