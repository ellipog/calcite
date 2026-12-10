import { type NextRequest } from 'next/server';
import { gunzipSync } from 'node:zlib';
import { allowUpload, createProfile, MAX_RAW_BYTES } from '@/lib/profile-store';
import { validateProfile } from '@/lib/profile-types';
import { SITE } from '@/lib/site';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function clientIp(req: NextRequest): string {
	return (
		req.headers.get('cf-connecting-ip') ||
		req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
		req.headers.get('x-real-ip') ||
		'local'
	);
}

function publicOrigin(req: NextRequest): string {
	const host = req.headers.get('host') || '';
	if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
		return `http://${host}`;
	}
	return SITE.url;
}

export async function POST(req: NextRequest) {
	if (!allowUpload(clientIp(req))) {
		return Response.json(
			{ error: 'Rate limit exceeded. Try again in a few minutes.' },
			{ status: 429, headers: { 'Cache-Control': 'no-store' } },
		);
	}

	const rawBuf = Buffer.from(await req.arrayBuffer());
	if (rawBuf.byteLength === 0) {
		return Response.json({ error: 'Empty request body.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
	}
	if (rawBuf.byteLength > MAX_RAW_BYTES) {
		return Response.json({ error: 'Profile payload exceeds 4 MiB limit.' }, { status: 413, headers: { 'Cache-Control': 'no-store' } });
	}

	const encoding = (req.headers.get('content-encoding') || '').toLowerCase();
	let jsonBytes: Buffer;
	try {
		if (encoding === 'gzip' || (rawBuf.byteLength >= 2 && rawBuf[0] === 0x1f && rawBuf[1] === 0x8b)) {
			jsonBytes = gunzipSync(rawBuf, { maxOutputLength: MAX_RAW_BYTES });
		} else {
			jsonBytes = rawBuf;
		}
	} catch {
		return Response.json({ error: 'Invalid or oversized gzip payload.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
	}

	let parsed: unknown;
	try {
		parsed = JSON.parse(jsonBytes.toString('utf8'));
	} catch {
		return Response.json({ error: 'Invalid JSON payload.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
	}

	const profile = validateProfile(parsed);
	if (!profile) {
		return Response.json(
			{ error: 'Payload is not a valid calcite-profile v1 document.' },
			{ status: 400, headers: { 'Cache-Control': 'no-store' } },
		);
	}

	const modeHeader = (req.headers.get('x-calcite-mode') || req.nextUrl.searchParams.get('mode') || 'ephemeral').toLowerCase();
	const mode: 'ephemeral' | 'shared' = modeHeader === 'shared' ? 'shared' : 'ephemeral';

	const saved = await createProfile(profile, mode);
	const url = `${publicOrigin(req)}/profile/${saved.id}`;

	return Response.json(
		{
			id: saved.id,
			url,
			mode: saved.mode,
			created_at: saved.createdAt,
			expires_at: saved.expiresAt,
			edit_token: saved.editToken,
		},
		{
			status: 201,
			headers: {
				'Cache-Control': 'no-store',
				'X-Robots-Tag': 'noindex, nofollow',
			},
		},
	);
}
