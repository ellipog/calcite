import { type NextRequest } from 'next/server';
import { gunzipSync } from 'node:zlib';
import { allowUpload, createProfile, MAX_RAW_BYTES } from '@/lib/profile-store';
import { validateProfile } from '@/lib/profile-types';
import { SITE } from '@/lib/site';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function clientIp(req: NextRequest): string {
	return req.headers.get('cf-connecting-ip') || 'local';
}

function publicOrigin(req: NextRequest): string {
	const host = req.headers.get('host') || '';
	if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
		return `http://${host}`;
	}
	return SITE.url;
}

async function readBodyCapped(req: NextRequest, maxBytes: number): Promise<Buffer | 'too_large'> {
	const cl = req.headers.get('content-length');
	if (cl) {
		const n = Number(cl);
		if (Number.isFinite(n) && n > maxBytes) return 'too_large';
	}
	const body = req.body;
	if (!body) return Buffer.alloc(0);
	const reader = body.getReader();
	const chunks: Uint8Array[] = [];
	let total = 0;
	try {
		for (;;) {
			const { done, value } = await reader.read();
			if (done) break;
			if (!value) continue;
			total += value.byteLength;
			if (total > maxBytes) {
				await reader.cancel().catch(() => {});
				return 'too_large';
			}
			chunks.push(value);
		}
	} finally {
		reader.releaseLock();
	}
	return Buffer.concat(chunks, total);
}

const NO_STORE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };

export async function POST(req: NextRequest) {
	if (!allowUpload(clientIp(req))) {
		return Response.json({ error: 'Rate limit exceeded. Try again in a few minutes.' }, { status: 429, headers: NO_STORE });
	}

	const rawBuf = await readBodyCapped(req, MAX_RAW_BYTES);
	if (rawBuf === 'too_large') {
		return Response.json({ error: 'Profile payload exceeds 4 MiB limit.' }, { status: 413, headers: NO_STORE });
	}
	if (rawBuf.byteLength === 0) {
		return Response.json({ error: 'Empty request body.' }, { status: 400, headers: NO_STORE });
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
		return Response.json({ error: 'Invalid or oversized gzip payload.' }, { status: 400, headers: NO_STORE });
	}

	let parsed: unknown;
	try {
		parsed = JSON.parse(jsonBytes.toString('utf8'));
	} catch {
		return Response.json({ error: 'Invalid JSON payload.' }, { status: 400, headers: NO_STORE });
	}

	const profile = validateProfile(parsed);
	if (!profile) {
		return Response.json({ error: 'Payload is not a valid calcite-profile v1 document.' }, { status: 400, headers: NO_STORE });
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
		{ status: 201, headers: NO_STORE },
	);
}
