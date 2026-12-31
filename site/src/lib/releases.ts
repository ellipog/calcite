// Server-side GitHub Releases discovery for /download and /download/archive.
// Reads published releases (dated nightlies on main + maintenance bugfix builds on older branches),
// fetches their nightly.json metadata, and falls back to the static RELEASE_LINES if the GitHub
// API is unavailable or rate-limited. Releases such as v1.0.0 are kept apart from those, in
// fetchReleases.

import {
	compareVersionsDesc,
	DEFAULT_RELEASE_LINE,
	hasVersionPage,
	isNightlyTag,
	isValidReleaseTag,
	parseVersionFromRelease,
	RELEASE_LINES,
	releaseDownloadBase,
	releasePageUrl,
	releaseVersion,
	type Nightly,
	type Release,
	type ReleaseBuild,
	type VersionLine,
} from '@/lib/downloads';

// Next keeps no answer over 2 MB, and each release is about 40 KB of one.
const PER_PAGE = 30;
const MAX_PAGES = 4;
const REPO_API = `https://api.github.com/repos/ellipog/calcite/releases?per_page=${PER_PAGE}`;
// GitHub's latest release, which is never a prerelease, so never a nightly.
const LATEST_METADATA = 'https://github.com/ellipog/calcite/releases/latest/download/nightly.json';
const MAX_NIGHTLIES = 50;
const MAX_METADATA_FETCHES = 20;
const MAX_RELEASES = 10;
const REVALIDATE_SECONDS = 300;

interface GithubReleaseAsset {
	name: string;
	size: number;
	browser_download_url: string;
}

interface GithubRelease {
	tag_name: string;
	name: string | null;
	draft: boolean;
	prerelease: boolean;
	published_at: string | null;
	created_at: string;
	html_url: string;
	assets: GithubReleaseAsset[];
}

function githubHeaders(): HeadersInit {
	const headers: Record<string, string> = {
		Accept: 'application/vnd.github+json',
		'User-Agent': 'calcite-site',
	};
	const token = process.env.GITHUB_TOKEN;
	if (token) headers.Authorization = `Bearer ${token}`;
	return headers;
}

async function fetchNightlyJson(tag: string, fresh = false): Promise<Nightly | null> {
	return fetchMetadata(`${releaseDownloadBase(tag)}nightly.json`, fresh);
}

async function fetchMetadata(url: string, fresh = false): Promise<Nightly | null> {
	try {
		const r = await fetch(url, {
			...(fresh ? { cache: 'no-store' as const } : { next: { revalidate: REVALIDATE_SECONDS } }),
			signal: AbortSignal.timeout(5000),
		});
		if (!r.ok) return null;
		return (await r.json()) as Nightly;
	} catch {
		return null;
	}
}

/** Calcite's version: the newest release, such as `1.0.0`, or before the first one the newest nightly's
 *  tag. Undefined when GitHub doesn't say. */
export async function newestVersion(): Promise<string | undefined> {
	const raw = (await fetchGithubReleases())?.filter((rel) => !rel.draft) ?? [];
	const releases = raw.flatMap((rel) => (rel.prerelease ? [] : (/^v(\d+\.\d+\.\d+)$/.exec(rel.tag_name)?.[1] ?? [])));
	if (releases.length > 0) return releases.sort(compareVersionsDesc)[0];
	const nightlies = raw.map((rel) => rel.tag_name).filter((tag) => /^nightly-\d{4}-\d{2}-\d{2}$/.test(tag));
	return nightlies.sort().at(-1);
}

async function fallbackCatalog(formatDate: (iso: string) => string): Promise<VersionLine[]> {
	const entries = await Promise.all(
		RELEASE_LINES.map(async (line) => {
			const meta = line.tag === 'nightly' ? null : await fetchNightlyJson(line.tag);
			const n = meta && Array.isArray(meta.assets) && meta.assets.every((asset) => typeof asset?.name === 'string') ? meta : null;
			const kind = line.kind ?? (isNightlyTag(line.tag) ? 'nightly' : 'maintenance');
			const build: ReleaseBuild = {
				tag: line.tag,
				title: `Calcite ${line.version}`,
				minecraft: n?.minecraft ?? line.version,
				kind,
				publishedAt: n?.built ?? n?.committed ?? '',
				committedDate: n ? formatDate(n.committed) : '',
				htmlUrl: releasePageUrl(line.tag),
				nightly: n,
			};
			return {
				version: n?.minecraft ?? line.version,
				tag: line.tag,
				kind,
				latest: line.latest,
				builds: n ? [build] : [],
			} satisfies VersionLine;
		}),
	);
	return entries;
}

// Every release, the newest first, or as many pages of them as GitHub gave.
const fetchGithubReleases = async (fresh = false): Promise<GithubRelease[] | null> => (await fetchGithubList(fresh))?.all ?? null;

// The same, and whether a page of them is missing.
async function fetchGithubList(fresh = false): Promise<{ all: GithubRelease[]; complete: boolean } | null> {
	const all = await fetchGithubPage(1, fresh);
	if (!all) return null;
	let complete = true;
	for (let page = 2; page <= MAX_PAGES && all.length === (page - 1) * PER_PAGE; page++) {
		const more = await fetchGithubPage(page, fresh);
		if (!more) complete = false;
		all.push(...(more ?? []));
	}
	return { all, complete };
}

async function fetchGithubPage(page: number, fresh: boolean): Promise<GithubRelease[] | null> {
	try {
		const r = await fetch(page === 1 ? REPO_API : `${REPO_API}&page=${page}`, {
			headers: githubHeaders(),
			...(fresh ? { cache: 'no-store' as const } : { next: { revalidate: REVALIDATE_SECONDS } }),
			signal: AbortSignal.timeout(5000),
		});
		if (r.ok) {
			const data = (await r.json()) as unknown;
			if (Array.isArray(data)) return data as GithubRelease[];
		}
	} catch {
		return null;
	}
	return null;
}

// The nightlies and maintenance builds, newest first.
function nightlies(raw: GithubRelease[]): GithubRelease[] {
	return raw
		.filter((rel) => !releaseVersion(rel.tag_name))
		.slice(0, MAX_NIGHTLIES)
		.filter((rel) => !rel.draft && isValidReleaseTag(rel.tag_name))
		.sort((a, b) => (b.published_at ?? b.created_at).localeCompare(a.published_at ?? a.created_at));
}


// The releases such as v1.0.0, the newest version first.
function stable(raw: GithubRelease[]): GithubRelease[] {
	return raw
		.filter((rel) => !rel.draft && !rel.prerelease && releaseVersion(rel.tag_name) && rel.assets.some((a) => a.name === 'nightly.json'))
		.sort((a, b) => compareVersionsDesc(a.tag_name.slice(1), b.tag_name.slice(1)));
}

// The published releases of Calcite, the newest version first; none before v1.0.0 is out. One whose
// metadata can't be read, or is another build's, is left out.
export async function fetchReleases(formatDate: (iso: string) => string = (iso) => iso.slice(0, 10)): Promise<Release[]> {
	const raw = await fetchGithubReleases();
	if (!raw) {
		const latest = await fetchMetadata(LATEST_METADATA);
		const release = latest?.tag ? asRelease(latest.tag, latest, latest.built, formatDate) : null;
		return release ? [release] : [];
	}
	const listed = stable(raw).slice(0, MAX_RELEASES);
	const releases = await Promise.all(
		listed.map((rel) => readRelease(rel, formatDate)),
	);
	return releases.filter((release) => release !== null);
}

async function readRelease(rel: GithubRelease, formatDate: (iso: string) => string): Promise<Release | null> {
	const release = asRelease(rel.tag_name, await fetchNightlyJson(rel.tag_name), rel.published_at ?? rel.created_at, formatDate);
	return release && { ...release, assets: rel.assets.map((a) => a.name) };
}

function asRelease(tag: string, meta: Nightly | null, publishedAt: string, formatDate: (iso: string) => string): Release | null {
	const version = releaseVersion(tag);
	if (!version || meta?.tag !== tag || !meta.minecraft || !Array.isArray(meta.assets)) return null;
	return {
		version,
		tag,
		title: `Calcite ${version}`,
		minecraft: meta.minecraft,
		kind: 'release',
		publishedAt,
		committedDate: formatDate(meta.committed ?? publishedAt),
		htmlUrl: releasePageUrl(tag),
		nightly: meta,
	};
}

export async function fetchReleaseCatalog(formatDate: (iso: string) => string = (iso) => iso.slice(0, 10)): Promise<VersionLine[]> {
	const raw = await fetchGithubReleases();

	if (!raw) {
		return fallbackCatalog(formatDate);
	}

	const valid = nightlies(raw);

	if (valid.length === 0) {
		return [];
	}

	const toFetch = valid.slice(0, MAX_METADATA_FETCHES);
	const metas = await Promise.all(
		toFetch.map(async (rel) => {
			const hasMeta = rel.assets.some((a) => a.name === 'nightly.json');
			return hasMeta ? fetchNightlyJson(rel.tag_name) : null;
		}),
	);

	const byVersion = new Map<string, ReleaseBuild[]>();
	for (let i = 0; i < valid.length; i++) {
		const rel = valid[i];
		const meta = i < metas.length ? metas[i] : null;
		const title = rel.name || rel.tag_name;
		const version = parseVersionFromRelease(rel.tag_name, title, meta) ?? DEFAULT_RELEASE_LINE.version;
		const kind: 'nightly' | 'maintenance' =
			meta?.kind === 'nightly' ? 'nightly' : meta?.kind === 'maintenance' ? 'maintenance' : isNightlyTag(rel.tag_name) ? 'nightly' : 'maintenance';
		const publishedAt = rel.published_at ?? rel.created_at;
		const build: ReleaseBuild = {
			tag: rel.tag_name,
			title,
			minecraft: version,
			kind,
			publishedAt,
			committedDate: formatDate(meta?.committed ?? publishedAt),
			htmlUrl: rel.html_url || releasePageUrl(rel.tag_name),
			nightly: meta,
			assets: rel.assets.map((a) => a.name),
		};
		const list = byVersion.get(version);
		if (list) list.push(build);
		else byVersion.set(version, [build]);
	}

	const lines: VersionLine[] = [];
	for (const [version, builds] of byVersion) {
		builds.sort((a, b) => {
			const da = a.nightly?.built ?? a.publishedAt;
			const db = b.nightly?.built ?? b.publishedAt;
			return db.localeCompare(da);
		});
		const newest = builds[0];
		const hasNightly = builds.some((b) => b.kind === 'nightly');
		lines.push({
			version,
			tag: newest.tag,
			kind: hasNightly ? 'nightly' : 'maintenance',
			builds,
		});
	}

	lines.sort((a, b) => {
		if (a.kind !== b.kind) return a.kind === 'nightly' ? -1 : 1;
		return compareVersionsDesc(a.version, b.version);
	});
	if (lines.length > 0) lines[0].latest = true;

	return lines;
}

// The tag to serve archives of: `latest` and `nightly` are the newest nightly, `release` the newest
// stable release, and any other tag is itself. Null is no such release, undefined that GitHub
// didn't say.
export async function resolveReleaseTag(tagOrAlias: string, options?: { fresh?: boolean }): Promise<string | null | undefined> {
	if (tagOrAlias === 'release') {
		const raw = await fetchGithubReleases(options?.fresh);
		if (raw) return stable(raw)[0]?.tag_name ?? null;
		const latest = (await fetchMetadata(LATEST_METADATA, options?.fresh))?.tag;
		return latest && releaseVersion(latest) ? latest : undefined;
	}
	if (tagOrAlias === 'latest' || tagOrAlias === 'nightly') {
		const raw = await fetchGithubReleases(options?.fresh);
		if (!raw) return undefined;
		if (raw.length > 0) {
			const valid = nightlies(raw);
			const nightly = valid.find((rel) => isNightlyTag(rel.tag_name)) ?? valid[0];
			if (nightly) return nightly.tag_name;
		}
		return null;
	}
	if (!isValidReleaseTag(tagOrAlias) && !releaseVersion(tagOrAlias)) return null;
	return tagOrAlias;
}

/** A stable release of Calcite, whose metadata may be missing. */
export type StableBuild = ReleaseBuild & { version: string };

/** A Minecraft version Calcite has builds for, with a page of its own. */
export interface MinecraftVersion {
	version: string;
	/** The newest nightly or, for a version that only gets fixes, the newest maintenance build. */
	nightly: ReleaseBuild | null;
	/** The stable releases for it, the newest first. */
	stable: StableBuild[];
	/** Whether the newest of them is Calcite's newest stable release. */
	newestStable: boolean;
}

/** Every Minecraft version with a page that GitHub has a build for, the newest first, and whether
 *  that's all of them. Null when GitHub doesn't say. */
export async function fetchMinecraftVersions(formatDate: (iso: string) => string = (iso) => iso.slice(0, 10)): Promise<{ versions: MinecraftVersion[]; complete: boolean } | null> {
	const list = await fetchGithubList();
	if (!list) return null;

	// The newest stable releases, and the last one for each older version those have pushed off.
	const named = stable(list.all).map((rel) => ({ rel, minecraft: parseVersionFromRelease('', rel.name ?? '', null) }));
	const picked = named.filter(({ minecraft }, i) => i < MAX_RELEASES || (minecraft && named.findIndex((other) => other.minecraft === minecraft) === i));
	const [lines, read] = await Promise.all([
		fetchReleaseCatalog(formatDate),
		Promise.all(
			picked.map(async ({ rel, minecraft }): Promise<StableBuild | null> => {
				const release = await readRelease(rel, formatDate);
				if (release || !minecraft) return release;
				// Its metadata can't be read, and its title says enough.
				const publishedAt = rel.published_at ?? rel.created_at;
				const version = rel.tag_name.slice(1);
				return { version, tag: rel.tag_name, title: `Calcite ${version}`, minecraft, kind: 'release', publishedAt, committedDate: formatDate(publishedAt), htmlUrl: releasePageUrl(rel.tag_name), nightly: null, assets: rel.assets.map((a) => a.name) };
			}),
		),
	]);
	const releases = read.filter((release) => release !== null);

	const found = new Set([...lines.filter((line) => line.builds.length > 0).map((line) => line.version), ...releases.map((release) => release.minecraft)]);
	const versions = [...found]
		.filter(hasVersionPage)
		.sort(compareVersionsDesc)
		.map((version) => ({
			version,
			nightly: lines.find((line) => line.version === version)?.builds[0] ?? null,
			stable: releases.filter((release) => release.minecraft === version),
			newestStable: releases[0]?.minecraft === version,
		}));
	return { versions, complete: list.complete };
}
