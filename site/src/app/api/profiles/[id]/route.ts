import { type NextRequest } from 'next/server';
import { deleteProfile, getProfile, isValidProfileId, keepAlive, markClosed, promoteToShared } from '@/lib/profile-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = {
	'Cache-Control': 'no-store',
	'X-Robots-Tag': 'noindex, nofollow',
};

const MAX_ACTION_BYTES = 4096;

function readToken(req: NextRequest, bodyToken?: unknown): string | null {
	return req.headers.get('x-calcite-token') || (typeof bodyToken === 'string' && bodyToken.length > 0 ? bodyToken : null);
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
	const { id } = await ctx.params;
	if (!isValidProfileId(id)) {
		return Response.json({ error: 'Invalid profile ID.' }, { status: 400, headers: NO_STORE });
	}
	const res = await getProfile(id, readToken(req));
	if (res.status === 'missing') {
		return Response.json({ error: 'Profile not found.' }, { status: 404, headers: NO_STORE });
	}
	if (res.status === 'expired') {
		return Response.json(
			{
				error: res.reason === 'closed' ? 'This private profile was deleted when its tab closed.' : 'This profile has expired.',
				reason: res.reason,
			},
			{ status: 410, headers: NO_STORE },
		);
	}
	return Response.json(
		{
			id: res.meta.id,
			mode: res.meta.mode,
			created_at: res.meta.createdAt,
			expires_at: res.meta.expiresAt,
			claimed_at: res.meta.claimedAt,
			...(res.grantedEditToken ? { edit_token: res.grantedEditToken } : {}),
			profile: res.profile,
		},
		{ headers: NO_STORE },
	);
}

async function handleAction(req: NextRequest, id: string) {
	if (!isValidProfileId(id)) {
		return Response.json({ error: 'Invalid profile ID.' }, { status: 400, headers: NO_STORE });
	}
	const cl = req.headers.get('content-length');
	if (cl && Number(cl) > MAX_ACTION_BYTES) {
		return Response.json({ error: 'Action payload too large.' }, { status: 413, headers: NO_STORE });
	}
	let body: Record<string, unknown> = {};
	try {
		const txt = await req.text();
		if (txt.length > MAX_ACTION_BYTES) {
			return Response.json({ error: 'Action payload too large.' }, { status: 413, headers: NO_STORE });
		}
		if (txt) body = JSON.parse(txt) as Record<string, unknown>;
	} catch {
		return Response.json({ error: 'Invalid JSON body.' }, { status: 400, headers: NO_STORE });
	}

	const action = typeof body.action === 'string' ? body.action : '';
	const token = readToken(req, body.token);

	if (action === 'share') {
		const res = await promoteToShared(id, token);
		if (!res.ok) {
			return Response.json({ error: res.error }, { status: res.code, headers: NO_STORE });
		}
		return Response.json(
			{
				id: res.meta.id,
				mode: res.meta.mode,
				expires_at: res.meta.expiresAt,
				...(res.editToken ? { edit_token: res.editToken } : {}),
			},
			{ headers: NO_STORE },
		);
	}

	if (action === 'close') {
		await markClosed(id, token);
		return Response.json({ ok: true }, { headers: NO_STORE });
	}

	if (action === 'keepalive') {
		const res = await keepAlive(id, token);
		if (!res.ok) {
			return Response.json({ error: 'Profile expired.' }, { status: 410, headers: NO_STORE });
		}
		return Response.json({ ok: true, expires_at: res.expiresAt }, { headers: NO_STORE });
	}

	if (action === 'delete') {
		const res = await deleteProfile(id, token);
		if (!res.ok) {
			return Response.json({ error: res.error }, { status: res.code, headers: NO_STORE });
		}
		return Response.json({ ok: true }, { headers: NO_STORE });
	}

	return Response.json({ error: 'Unknown action.' }, { status: 400, headers: NO_STORE });
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
	const { id } = await ctx.params;
	return handleAction(req, id);
}

// `navigator.sendBeacon` always issues POST, so support the same lifecycle actions here.
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
	const { id } = await ctx.params;
	return handleAction(req, id);
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
	const { id } = await ctx.params;
	if (!isValidProfileId(id)) {
		return Response.json({ error: 'Invalid profile ID.' }, { status: 400, headers: NO_STORE });
	}
	const res = await deleteProfile(id, readToken(req));
	if (!res.ok) {
		return Response.json({ error: res.error }, { status: res.code, headers: NO_STORE });
	}
	return Response.json({ ok: true }, { headers: NO_STORE });
}
