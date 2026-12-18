// Server-side GitHub Releases discovery for /download and /download/archive.
// Reads published releases (dated nightlies on main + maintenance bugfix builds on older branches),
// fetches their nightly.json metadata, and falls back to the static RELEASE_LINES if the GitHub
// API is unavailable or rate-limited.

import {
	compareVersionsDesc,
	DEFAULT_RELEASE_LINE,
	isNightlyTag,
	isValidReleaseTag,
	parseVersionFromRelease,
	RELEASE_LINES,
	releaseDownloadBase,
	releasePageUrl,
	type Nightly,
	type ReleaseBuild,
	type VersionLine,
} from '@/lib/downloads';

const REPO_API = 'https://api.github.com/repos/ellipog/calcite';
const MAX_METADATA_FETCHES = 20;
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
	try {
		const r = await fetch(`${releaseDownloadBase(tag)}nightly.json`, {
			...(fresh ? { cache: 'no-store' as const } : { next: { revalidate: REVALIDATE_SECONDS } }),
			signal: AbortSignal.timeout(5000),
		});
		if (!r.ok) return null;
		return (await r.json()) as Nightly;
	} catch {
		return null;
	}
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

async function fetchGithubReleases(fresh = false): Promise<GithubRelease[] | null> {
	try {
		const r = await fetch(`${REPO_API}/releases?per_page=50`, {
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

export async function fetchMaintainedVersions(): Promise<string[] | null> {
	try {
		// nightly.yml publishes bugfix builds from the live 26.* branches, not from old tags.
		const r = await fetch(`${REPO_API}/git/matching-refs/heads/26.`, {
			headers: githubHeaders(),
			next: { revalidate: REVALIDATE_SECONDS },
			signal: AbortSignal.timeout(5000),
		});
		if (!r.ok) return null;
		const refs: unknown = await r.json();
		if (!Array.isArray(refs) || !refs.every((entry) => typeof entry?.ref === 'string')) return null;
		return refs.flatMap(({ ref }) => {
			const version = /^refs\/heads\/(26\.\d+(?:\.\d+)?)$/.exec(ref)?.[1];
			return version ? [version] : [];
		});
	} catch {
		return null;
	}
}

export async function fetchReleaseCatalog(formatDate: (iso: string) => string = (iso) => iso.slice(0, 10)): Promise<VersionLine[]> {
	const raw = await fetchGithubReleases();

	if (!raw) {
		return fallbackCatalog(formatDate);
	}

	const valid = raw
		.filter((rel) => !rel.draft && isValidReleaseTag(rel.tag_name))
		.sort((a, b) => (b.published_at ?? b.created_at).localeCompare(a.published_at ?? a.created_at));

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

export async function resolveReleaseTag(tagOrAlias: string, options?: { fresh?: boolean }): Promise<string | null | undefined> {
	if (tagOrAlias === 'latest' || tagOrAlias === 'nightly') {
		const raw = await fetchGithubReleases(options?.fresh);
		if (!raw) return undefined;
		if (raw.length > 0) {
			const valid = raw
				.filter((rel) => !rel.draft && isValidReleaseTag(rel.tag_name))
				.sort((a, b) => (b.published_at ?? b.created_at).localeCompare(a.published_at ?? a.created_at));
			const nightly = valid.find((rel) => isNightlyTag(rel.tag_name)) ?? valid[0];
			if (nightly) return nightly.tag_name;
		}
		return null;
	}
	if (!isValidReleaseTag(tagOrAlias)) return null;
	return tagOrAlias;
}
