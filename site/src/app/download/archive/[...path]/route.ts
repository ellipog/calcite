import { ALLOWED_RELEASE_TAGS, ARCHIVE_MIMES, DEFAULT_RELEASE_LINE, releaseDownloadBase } from '@/lib/downloads';

// The nightly archives, passed through from GitHub so the download page's setup can read them:
// GitHub's release downloads send no CORS headers, so a page can't fetch them itself. The page
// adds its files in the browser (lib/setup/archive.ts); nothing it sets comes here. Both
// /download/archive/<tag>/<file> and /download/archive/<file> (default release line) share one
// catch-all handler because Next.js forbids sibling dynamic segments with different slug names
// ([file] vs [tag]) at runtime. Only configured release tags and the five archives' names are
// served, and a CDN may keep each for an hour, as the nightly changes daily.

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
	const { path } = await params;
	let tag: string;
	let file: string;
	if (path.length === 1) {
		tag = DEFAULT_RELEASE_LINE.tag;
		file = path[0];
	} else if (path.length === 2) {
		[tag, file] = path;
	} else {
		return new Response('No such archive', { status: 404 });
	}
	if (!ALLOWED_RELEASE_TAGS.has(tag)) return new Response('No such release', { status: 404 });
	const type = ARCHIVE_MIMES[file];
	if (!type) return new Response('No such archive', { status: 404 });
	let r: Response;
	try {
		// not into Next's data cache, which isn't for files this size
		r = await fetch(releaseDownloadBase(tag) + file, { cache: 'no-store', signal: AbortSignal.timeout(60_000) });
	} catch {
		return new Response('GitHub didn’t answer', { status: 502 });
	}
	if (!r.ok || !r.body) return new Response(`GitHub said ${r.status}`, { status: 502 });
	const headers = new Headers({ 'Content-Type': type, 'Cache-Control': 'public, max-age=0, s-maxage=3600' });
	const length = r.headers.get('content-length');
	if (length) headers.set('Content-Length', length);
	return new Response(r.body, { headers });
}
