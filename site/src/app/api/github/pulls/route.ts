import { isModel } from '@/lib/github';
import { githubPulls } from '@/lib/github-live';

// The newest pull requests made with one model, for the models' chart on /github.

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(req: Request) {
	const asked = new URL(req.url).searchParams;
	const model = asked.get('model'), limit = Number(asked.get('limit') ?? 20);
	if (!isModel(model) || !Number.isSafeInteger(limit) || limit < 1) return new Response(null, { status: 400, headers: NO_STORE });
	const pulls = await githubPulls(model, limit);
	return pulls ? Response.json(pulls, { headers: NO_STORE }) : new Response(null, { status: 503, headers: NO_STORE });
}
