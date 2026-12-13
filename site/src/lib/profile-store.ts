// Disk-backed store for hosted Calcite profiles (`calcitemc.com/api/profiles`).
//
// Two lifecycles:
// - `ephemeral` (default): stays unclaimed for 15 minutes waiting for the player/admin to click
//   the link. Once opened, gets a sliding 30-minute lease (max 2 hours) and deletes 15 seconds
//   after the tab closes (`sendBeacon` close event, giving a brief grace window for F5 refreshes).
//   Can be promoted to `shared` (24h) at any time from the viewer.
// - `shared`: lives for 24 hours, readable by anyone with the link, ignores tab-close beacons,
//   and can be deleted early by the creator using their edit token.

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { CalciteProfile } from './profile-types';

const STORE_DIR = process.env.CALCITE_PROFILES_DIR || path.join(os.tmpdir(), 'calcite-profiles');

export const UNCLAIMED_TTL_MS = 15 * 60_000; // 15 minutes to click the link
export const EPHEMERAL_LEASE_MS = 30 * 60_000; // 30 minutes active sliding lease
export const EPHEMERAL_MAX_MS = 2 * 3600_000; // 2 hours absolute cap for ephemeral
export const CLOSE_GRACE_MS = 15_000; // 15s grace so F5 reload cancels delete-on-close
export const SHARED_TTL_MS = 24 * 3600_000; // 24 hours for shareable profiles

export const MAX_RAW_BYTES = 4 * 1024 * 1024; // 4 MiB uncompressed JSON cap
const MAX_PROFILES = 1500;
const MAX_STORE_BYTES = 256 * 1024 * 1024; // 256 MiB total disk cap
const RATE_WINDOW_MS = 10 * 60_000;
const RATE_MAX_UPLOADS = 30;

const ID_RE = /^[A-Za-z0-9_-]{10,20}$/;

export interface ProfileMeta {
	id: string;
	mode: 'ephemeral' | 'shared';
	createdAt: number;
	claimedAt: number | null;
	expiresAt: number;
	deleteAt: number | null;
	tokenClaimed: boolean;
	editTokenHash: string;
	sizeBytes: number;
}

const rateBuckets = new Map<string, number[]>();
let lastSweep = 0;

function hashToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

function tokensEqual(token: string, expectedHash: string): boolean {
	const actual = Buffer.from(hashToken(token), 'hex');
	const expected = Buffer.from(expectedHash, 'hex');
	return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function isValidProfileId(id: string): boolean {
	return ID_RE.test(id);
}

function metaPath(id: string): string {
	return path.join(STORE_DIR, `${id}.meta.json`);
}

function dataPath(id: string): string {
	return path.join(STORE_DIR, `${id}.json.gz`);
}

async function ensureDir(): Promise<void> {
	await fs.mkdir(STORE_DIR, { recursive: true });
}

async function writeAtomic(file: string, content: Buffer | string): Promise<void> {
	const tmp = `${file}.tmp.${randomBytes(4).toString('hex')}`;
	await fs.writeFile(/* turbopackIgnore: true */ tmp, content);
	await fs.rename(/* turbopackIgnore: true */ tmp, /* turbopackIgnore: true */ file);
}

async function removeProfileFiles(id: string): Promise<void> {
	await Promise.allSettled([
		fs.unlink(/* turbopackIgnore: true */ metaPath(id)),
		fs.unlink(/* turbopackIgnore: true */ dataPath(id)),
	]);
}

async function readMeta(id: string): Promise<ProfileMeta | null> {
	if (!isValidProfileId(id)) return null;
	try {
		const raw = await fs.readFile(/* turbopackIgnore: true */ metaPath(id), 'utf8');
		const m = JSON.parse(raw) as ProfileMeta;
		if (!m || m.id !== id) return null;
		return m;
	} catch {
		return null;
	}
}

function isExpired(m: ProfileMeta, now: number): boolean {
	if (now >= m.expiresAt) return true;
	if (m.mode === 'ephemeral' && m.deleteAt !== null && now >= m.deleteAt) return true;
	return false;
}

/** Sliding-window IP rate limiter for uploads. */
export function allowUpload(ip: string): boolean {
	const now = Date.now();
	const key = ip || 'unknown';
	const list = (rateBuckets.get(key) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
	if (list.length >= RATE_MAX_UPLOADS) {
		rateBuckets.set(key, list);
		return false;
	}
	list.push(now);
	rateBuckets.set(key, list);
	if (rateBuckets.size > 4096) {
		for (const [k, v] of rateBuckets) {
			if (v.every((ts) => now - ts >= RATE_WINDOW_MS)) rateBuckets.delete(k);
		}
	}
	return true;
}

/** Removes expired profiles and enforces total count/size caps. */
export async function sweepExpired(force = false): Promise<void> {
	const now = Date.now();
	if (!force && now - lastSweep < 20_000) return;
	lastSweep = now;
	try {
		await ensureDir();
		const files = await fs.readdir(/* turbopackIgnore: true */ STORE_DIR);
		const liveIds = new Set<string>();
		const metas: ProfileMeta[] = [];
		let totalBytes = 0;
		for (const f of files) {
			if (f.includes('.tmp.')) {
				const fp = path.join(STORE_DIR, f);
				try {
					const st = await fs.stat(/* turbopackIgnore: true */ fp);
					if (now - st.mtimeMs > 5 * 60_000) await fs.unlink(/* turbopackIgnore: true */ fp);
				} catch {
					// ignore
				}
				continue;
			}
			if (!f.endsWith('.meta.json')) continue;
			const id = f.slice(0, -'.meta.json'.length);
			const m = await readMeta(id);
			if (!m || isExpired(m, now)) {
				await removeProfileFiles(id);
				continue;
			}
			liveIds.add(id);
			metas.push(m);
			totalBytes += m.sizeBytes;
		}
		for (const f of files) {
			if (!f.endsWith('.json.gz')) continue;
			const id = f.slice(0, -'.json.gz'.length);
			if (!liveIds.has(id)) {
				const fp = path.join(STORE_DIR, f);
				try {
					const st = await fs.stat(/* turbopackIgnore: true */ fp);
					if (now - st.mtimeMs > 5 * 60_000) await fs.unlink(/* turbopackIgnore: true */ fp);
				} catch {
					// ignore
				}
			}
		}
		if (metas.length > MAX_PROFILES || totalBytes > MAX_STORE_BYTES) {
			// Evict ephemeral profiles first (oldest first), then oldest shared profiles.
			metas.sort((a, b) => {
				if (a.mode !== b.mode) return a.mode === 'ephemeral' ? -1 : 1;
				return a.createdAt - b.createdAt;
			});
			while (metas.length > 0 && (metas.length > MAX_PROFILES || totalBytes > MAX_STORE_BYTES)) {
				const victim = metas.shift()!;
				totalBytes -= victim.sizeBytes;
				await removeProfileFiles(victim.id);
			}
		}
	} catch {
		// Sweep errors should never fail requests.
	}
}

export async function createProfile(
	profile: CalciteProfile,
	mode: 'ephemeral' | 'shared',
): Promise<{ id: string; mode: 'ephemeral' | 'shared'; createdAt: number; expiresAt: number; editToken: string }> {
	await ensureDir();
	void sweepExpired(false);
	const now = Date.now();
	const id = randomBytes(9).toString('base64url'); // 12 URL-safe chars, 72 bits entropy
	const editToken = randomBytes(18).toString('base64url');
	const gz = gzipSync(Buffer.from(JSON.stringify(profile), 'utf8'), { level: 6 });
	const expiresAt = mode === 'shared' ? now + SHARED_TTL_MS : now + UNCLAIMED_TTL_MS;
	const meta: ProfileMeta = {
		id,
		mode,
		createdAt: now,
		claimedAt: null,
		expiresAt,
		deleteAt: null,
		tokenClaimed: mode === 'shared',
		editTokenHash: hashToken(editToken),
		sizeBytes: gz.byteLength,
	};
	await writeAtomic(dataPath(id), gz);
	await writeAtomic(metaPath(id), JSON.stringify(meta));
	return { id, mode, createdAt: now, expiresAt, editToken };
}

async function readProfileData(id: string): Promise<CalciteProfile | null> {
	try {
		const rawGz = await fs.readFile(/* turbopackIgnore: true */ dataPath(id));
		return JSON.parse(gunzipSync(rawGz, { maxOutputLength: MAX_RAW_BYTES }).toString('utf8')) as CalciteProfile;
	} catch {
		return null;
	}
}

function expiryReason(m: ProfileMeta, now: number): 'closed' | 'expired' {
	return m.mode === 'ephemeral' && m.deleteAt !== null && now >= m.deleteAt ? 'closed' : 'expired';
}

export async function getProfile(
	id: string,
	providedToken?: string | null,
): Promise<
	| { status: 'ok'; meta: ProfileMeta; profile: CalciteProfile; grantedEditToken?: string }
	| { status: 'missing' }
	| { status: 'expired'; reason: 'closed' | 'expired' }
> {
	const meta = await readMeta(id);
	if (!meta) return { status: 'missing' };
	const now = Date.now();
	if (isExpired(meta, now)) {
		await removeProfileFiles(id);
		return { status: 'expired', reason: expiryReason(meta, now) };
	}

	const profile = await readProfileData(id);
	if (!profile) {
		await removeProfileFiles(id);
		return { status: 'missing' };
	}

	let grantedEditToken: string | undefined;
	if (meta.mode === 'ephemeral') {
		const updated: ProfileMeta = { ...meta };
		if (updated.claimedAt === null) {
			updated.claimedAt = now;
		}
		// Refreshing or re-opening cancels any pending close-grace timer and renews lease up to max cap.
		updated.deleteAt = null;
		updated.expiresAt = Math.min(updated.createdAt + EPHEMERAL_MAX_MS, now + EPHEMERAL_LEASE_MS);
		// Grant a fresh browser session token on first claim so the viewer can promote to 24h or delete.
		if (!updated.tokenClaimed) {
			const freshToken = randomBytes(18).toString('base64url');
			updated.editTokenHash = hashToken(freshToken);
			updated.tokenClaimed = true;
			grantedEditToken = freshToken;
		} else if (providedToken && tokensEqual(providedToken, updated.editTokenHash)) {
			grantedEditToken = providedToken;
		}
		await writeAtomic(metaPath(id), JSON.stringify(updated));
		return { status: 'ok', meta: updated, profile, grantedEditToken };
	}

	if (providedToken && tokensEqual(providedToken, meta.editTokenHash)) {
		grantedEditToken = providedToken;
	}
	return { status: 'ok', meta, profile, grantedEditToken };
}

/** Reads a profile without changing anything: no claim, no lease renewed, no edit token granted,
 *  nothing deleted. Link previews use it, since a chat app unfurling a private link must not take
 *  its first open, and with it the edit token, from the person it was made for. Only a shared
 *  profile comes back with its data; a private one is only `private`, so no preview can show it. */
export async function peekProfile(
	id: string,
): Promise<{ status: 'ok'; profile: CalciteProfile } | { status: 'private' } | { status: 'missing' } | { status: 'expired'; reason: 'closed' | 'expired' }> {
	const meta = await readMeta(id);
	if (!meta) return { status: 'missing' };
	const now = Date.now();
	if (isExpired(meta, now)) return { status: 'expired', reason: expiryReason(meta, now) };
	if (meta.mode !== 'shared') return { status: 'private' };
	const profile = await readProfileData(id);
	if (!profile) return { status: 'missing' };
	return { status: 'ok', profile };
}

/** Promotes an ephemeral profile to a 24-hour shareable link. */
export async function promoteToShared(id: string, token?: string | null): Promise<{ ok: true; meta: ProfileMeta; editToken?: string } | { ok: false; code: number; error: string }> {
	const meta = await readMeta(id);
	if (!meta) return { ok: false, code: 404, error: 'Profile not found.' };
	const now = Date.now();
	if (isExpired(meta, now)) {
		await removeProfileFiles(id);
		return { ok: false, code: 410, error: 'Profile has expired.' };
	}
	if (meta.mode === 'shared') {
		return { ok: true, meta };
	}
	if (meta.tokenClaimed && (!token || !tokensEqual(token, meta.editTokenHash))) {
		return { ok: false, code: 403, error: 'Only the viewer session that opened this private profile can promote it.' };
	}
	let newToken: string | undefined;
	const updated: ProfileMeta = {
		...meta,
		mode: 'shared',
		deleteAt: null,
		expiresAt: now + SHARED_TTL_MS,
	};
	if (!token) {
		newToken = randomBytes(18).toString('base64url');
		updated.editTokenHash = hashToken(newToken);
		updated.tokenClaimed = true;
	}
	await writeAtomic(metaPath(id), JSON.stringify(updated));
	return { ok: true, meta: updated, editToken: newToken };
}

/** Marks an ephemeral profile for deletion after the brief reload grace window. */
export async function markClosed(id: string, token?: string | null): Promise<boolean> {
	const meta = await readMeta(id);
	if (!meta || meta.mode !== 'ephemeral') return false;
	if (meta.tokenClaimed && (!token || !tokensEqual(token, meta.editTokenHash))) return false;
	const now = Date.now();
	const updated: ProfileMeta = {
		...meta,
		deleteAt: now + CLOSE_GRACE_MS,
	};
	await writeAtomic(metaPath(id), JSON.stringify(updated));
	return true;
}

/** Extends an active ephemeral profile's lease and cancels any pending close timer. */
export async function keepAlive(id: string, token?: string | null): Promise<{ ok: boolean; expiresAt?: number }> {
	const meta = await readMeta(id);
	if (!meta) return { ok: false };
	const now = Date.now();
	if (isExpired(meta, now)) {
		await removeProfileFiles(id);
		return { ok: false };
	}
	if (meta.mode !== 'ephemeral') return { ok: true, expiresAt: meta.expiresAt };
	if (meta.tokenClaimed && (!token || !tokensEqual(token, meta.editTokenHash))) return { ok: false };
	const updated: ProfileMeta = {
		...meta,
		deleteAt: null,
		expiresAt: Math.min(meta.createdAt + EPHEMERAL_MAX_MS, now + EPHEMERAL_LEASE_MS),
	};
	await writeAtomic(metaPath(id), JSON.stringify(updated));
	return { ok: true, expiresAt: updated.expiresAt };
}

/** Immediately deletes a profile if the caller holds its edit token. */
export async function deleteProfile(id: string, token?: string | null): Promise<{ ok: boolean; code: number; error?: string }> {
	const meta = await readMeta(id);
	if (!meta) return { ok: false, code: 404, error: 'Profile not found.' };
	if (!token || !tokensEqual(token, meta.editTokenHash)) {
		return { ok: false, code: 403, error: 'Missing or invalid delete token.' };
	}
	await removeProfileFiles(id);
	return { ok: true, code: 200 };
}
