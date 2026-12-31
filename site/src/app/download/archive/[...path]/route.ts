import { ARCHIVE_MIMES, releaseDownloadBase } from '@/lib/downloads';
import { resolveReleaseTag } from '@/lib/releases';

// Release archives passed through from GitHub so the download page's setup can read them (GitHub
// sends no CORS headers) and so scripts/Dockerfiles have a stable latest URL at
// /download/archive/<file>. Both /download/archive/<tag>/<file> and /download/archive/<file>
// share one catch-all handler because Next.js forbids sibling dynamic segments with different
// slug names at runtime. Only valid release tags (or an alias: `latest` and `nightly` for the newest
// nightly, `release` for the newest stable release) and the release archive filenames are served; a
// CDN may keep each for an hour, an alias for five minutes.

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
	const { path } = await params;
	let rawTag: string;
	let file: string;
	if (path.length === 1) {
		rawTag = 'latest';
		file = path[0];
	} else if (path.length === 2) {
		[rawTag, file] = path;
	} else {
		return new Response('No such archive', { status: 404 });
	}
	const type = ARCHIVE_MIMES[file];
	if (!type) return new Response('No such archive', { status: 404 });
	const isAlias = rawTag === 'latest' || rawTag === 'nightly' || rawTag === 'release';
	let tag = await resolveReleaseTag(rawTag);
	if (tag === undefined) return new Response('Release availability could not be verified', { status: 502 });
	if (!tag) return new Response('No such release', { status: 404 });
	const fetchArchive = (t: string) => fetch(releaseDownloadBase(t) + file, { cache: 'no-store', signal: AbortSignal.timeout(60_000) });
	let r: Response;
	try {
		// not into Next's data cache, which isn't for files this size
		r = await fetchArchive(tag);
		if (r.status === 404 && isAlias) {
			const freshTag = await resolveReleaseTag(rawTag, { fresh: true });
			if (freshTag && freshTag !== tag) {
				tag = freshTag;
				r = await fetchArchive(tag);
			}
		}
	} catch {
		return new Response('GitHub didn’t answer', { status: 502 });
	}
	if (!r.ok || !r.body) return new Response(`GitHub said ${r.status}`, { status: 502 });
	const sMaxAge = isAlias ? 300 : 3600;
	const headers = new Headers({ 'Content-Type': type, 'Cache-Control': `public, max-age=0, s-maxage=${sMaxAge}` });
	const length = r.headers.get('content-length');
	if (length) headers.set('Content-Length', length);
	return new Response(r.body, { headers });
}
