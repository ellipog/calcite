import { isKey, take, tell } from '@/lib/github-live';

// GitHub's webhook on the repo, for the numbers on /github: merged and edited pull requests, and
// finished CI runs. The key in its address is what shows that a message is GitHub's.

export const dynamic = 'force-dynamic';

const MOST_BYTES = 4 << 20;
const NO_STORE = { 'Cache-Control': 'no-store' };

export async function POST(req: Request) {
	if (!isKey(new URL(req.url).searchParams.get('key'))) return new Response(null, { status: 403, headers: NO_STORE });
	if (Number(req.headers.get('content-length')) > MOST_BYTES) return new Response(null, { status: 413, headers: NO_STORE });
	let message: unknown;
	try {
		message = await req.json();
	} catch {
		return new Response(null, { status: 400, headers: NO_STORE });
	}
	const changed = take(req.headers.get('x-github-event'), message);
	if (changed) tell();
	return Response.json({ changed }, { headers: NO_STORE });
}
