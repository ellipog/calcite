import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { phaseShares, profilePreview } from '@/lib/profile-preview';
import type { ProfileMeta } from '@/lib/profile-store';
import { makeSampleProfile, type CalciteProfile } from '@/lib/profile-types';

// A slow server: 2 players, 359 ticks over 53 s at 6.78 TPS, entities over half of every tick.
function slow(): CalciteProfile {
	const p = makeSampleProfile();
	p.duration_ms = 52955;
	p.tick_count = 359;
	p.server = { ...p.server, mc_version: '26.4', players: 2, tick_rate: 20 };
	p.summary = { ...p.summary, tps_avg: 6.78, mspt_mean: 147.5, mspt_max: 374.41 };
	const ms = 1e6;
	p.phases = [
		{ id: 'entities', label: 'Entities', total_ns: 590 * ms, max_ns: 0, ticks: 359 },
		{ id: 'block_entities', label: 'Block Entities', total_ns: 200 * ms, max_ns: 0, ticks: 359 },
		{ id: 'chunks', label: 'Chunk Ticking', total_ns: 90 * ms, max_ns: 0, ticks: 359 },
		{ id: 'scheduled', label: 'Scheduled Tasks', total_ns: 60 * ms, max_ns: 0, ticks: 359 },
		{ id: 'network', label: 'Network & Packets', total_ns: 60 * ms, max_ns: 0, ticks: 359 },
		{ id: 'functions', label: 'Datapack Functions', total_ns: 0, max_ns: 0, ticks: 359 },
	];
	return p;
}

test('a shared profile previews its tick rate, length, players and where the tick time went', () => {
	const v = profilePreview(slow());
	assert.equal(v.title, 'Profile: 6.8 TPS, 147.5 ms a tick');
	assert.equal(
		v.description,
		'52s, 359 ticks on Minecraft 26.4 with 2 players. Entities took 59% of the tick time, block entities 20%, chunk ticking 9%. Slowest tick 374.4 ms.',
	);
	assert.ok(v.description.length <= 160);
	assert.equal(v.facts, 'Minecraft 26.4 · 2 players · 52s, 359 ticks');
	assert.deepEqual([v.tps, v.rate, v.mean, v.slowest], ['6.8', '20', '147.5', '374.4']);
});

test('a target tick rate shows as the server set it, fractions and all', () => {
	const p = slow();
	p.server = { ...p.server, tick_rate: 12.5 };
	assert.equal(profilePreview(p).rate, '12.5');
	p.server = { ...p.server, tick_rate: 20 };
	assert.equal(profilePreview(p).rate, '20');
});

test('the longest phase names shorten or drop so the description fits, and the slowest tick stays', () => {
	const p = slow();
	p.duration_ms = 2 * 86_400_000 + 3 * 3_600_000;
	p.tick_count = 3_456_000;
	p.server = { ...p.server, players: 100 };
	p.summary = { ...p.summary, mspt_max: 15234.5 };
	const ms = 1e6;
	p.phases = [
		{ id: 'block_ticks', label: 'Block & Fluid Ticks', total_ns: 400 * ms, max_ns: 0, ticks: 1 },
		{ id: 'functions', label: 'Datapack Functions', total_ns: 330 * ms, max_ns: 0, ticks: 1 },
		{ id: 'network', label: 'Network & Packets', total_ns: 270 * ms, max_ns: 0, ticks: 1 },
	];
	const v = profilePreview(p);
	assert.equal(
		v.description,
		'2d 3h, 3456000 ticks on Minecraft 26.4 with 100 players. Blocks took 40% of the tick time, functions 33%, network 27%. Slowest tick 15234.5 ms.',
	);
	assert.ok(v.description.length <= 160);

	// a version string longer than any real one still keeps the slowest tick
	p.server = { ...p.server, mc_version: 'x'.repeat(200) };
	const long = profilePreview(p).description;
	assert.ok(long.length <= 160);
	assert.ok(long.endsWith(' Slowest tick 15234.5 ms.'));
});

test('the three largest phases come largest first, with their share of all the phase time', () => {
	const shares = phaseShares(slow());
	assert.deepEqual(
		shares.map((s) => s.label),
		['Entities', 'Block Entities', 'Chunk Ticking'],
	);
	assert.deepEqual(
		shares.map((s) => Math.round(s.share * 100)),
		[59, 20, 9],
	);
});

test('a profile with no phase time names none and says nothing of them', () => {
	const p = slow();
	p.phases = [];
	assert.deepEqual(phaseShares(p), []);
	assert.ok(!profilePreview(p).description.includes('took'));
});

test('a link preview gets no data from a private profile and leaves it unclaimed', async () => {
	const dir = mkdtempSync(join(tmpdir(), 'calcite-profiles-test-'));
	process.env.CALCITE_PROFILES_DIR = dir;
	try {
		await peekWithoutClaiming(dir);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

async function peekWithoutClaiming(dir: string) {
	const store = await import('@/lib/profile-store');
	const made = await store.createProfile(makeSampleProfile(), 'ephemeral');
	for (let i = 0; i < 2; i++) {
		// only the status: no numbers, no meta
		assert.deepEqual(await store.peekProfile(made.id), { status: 'private' });
		const stored = JSON.parse(readFileSync(join(dir, `${made.id}.meta.json`), 'utf8')) as ProfileMeta;
		assert.equal(stored.claimedAt, null);
		assert.equal(stored.tokenClaimed, false);
	}
	// A shared profile comes back with its data.
	const shared = await store.createProfile(makeSampleProfile(), 'shared');
	const peekedShared = await store.peekProfile(shared.id);
	assert.equal(peekedShared.status, 'ok');
	assert.ok(peekedShared.status === 'ok' && peekedShared.profile.tick_count > 0);
	// The first real open of the private one still gets the edit token.
	const opened = await store.getProfile(made.id);
	assert.equal(opened.status, 'ok');
	assert.ok(opened.status === 'ok' && opened.grantedEditToken);
	assert.equal((await store.peekProfile('nothing-here-at-all')).status, 'missing');
	// An expired one is only that, and peeking leaves its files for the sweep.
	const metaFile = join(dir, `${shared.id}.meta.json`);
	const sharedMeta = JSON.parse(readFileSync(metaFile, 'utf8')) as ProfileMeta;
	writeFileSync(metaFile, JSON.stringify({ ...sharedMeta, expiresAt: Date.now() - 1 }));
	assert.deepEqual(await store.peekProfile(shared.id), { status: 'expired' });
	assert.ok(existsSync(metaFile));
}

test('Bokmål profile previews localize measurements, phases and player counts', () => {
	const p = slow();
	p.server.tick_rate = 12.5;
	const v = profilePreview(p, 'nb');
	assert.equal(v.title, 'Profil · 6,8 TPS, 147,5 ms per tick');
	assert.equal(v.rate, '12,5');
	assert.equal(v.phases[0].label, 'Entiteter');
	assert.match(v.facts, /2 spillere · 52 s, 359 tick/);
	assert.match(v.description, /Tregeste tick tok 374,4 ms\.$/);
	assert.ok(v.description.length <= 160);
});
