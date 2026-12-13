import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { legend } from '@/lib/profile-card';
import { phaseShares, profilePreview, RANK_TONE } from '@/lib/profile-preview';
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
	assert.deepEqual([v.tps, v.rate, v.mean, v.slowest], ['6.8', 20, '147.5', '374.4']);
});

test('the three largest phases keep their names and the profiler fills, the rest share one', () => {
	const shares = phaseShares(slow());
	assert.deepEqual(
		shares.map((s) => s.label),
		['Entities', 'Block Entities', 'Chunk Ticking', 'Rest'],
	);
	assert.deepEqual(
		shares.map((s) => s.short),
		['Entities', 'Block Ent.', 'Chunks', 'Rest'],
	);
	assert.deepEqual(
		shares.map((s) => s.tone),
		[...RANK_TONE],
	);
	assert.equal(Math.round(shares.reduce((a, s) => a + s.share, 0) * 1e9), 1e9);
	assert.equal(Math.round(shares[3].share * 100), 12);
});

test('a profile with no phase time names none and says nothing of them', () => {
	const p = slow();
	p.phases = [];
	assert.deepEqual(phaseShares(p), []);
	assert.ok(!profilePreview(p).description.includes('took'));
});

test("the card's legend uses the phases' full names, or their short ones when those don't fit", () => {
	const p = slow();
	assert.deepEqual(legend(phaseShares(p)), ['Entities 59%', 'Block Entities 20%', 'Chunk Ticking 9%', 'Rest 12%']);
	const ms = 1e6;
	p.phases = [
		{ id: 'block_ticks', label: 'Block & Fluid Ticks', total_ns: 400 * ms, max_ns: 0, ticks: 359 },
		{ id: 'functions', label: 'Datapack Functions', total_ns: 300 * ms, max_ns: 0, ticks: 359 },
		{ id: 'network', label: 'Network & Packets', total_ns: 200 * ms, max_ns: 0, ticks: 359 },
		{ id: 'other', label: 'Other', total_ns: 100 * ms, max_ns: 0, ticks: 359 },
	];
	assert.deepEqual(legend(phaseShares(p)), ['Blocks 40%', 'Functions 30%', 'Network 20%', 'Rest 10%']);
});

test('a link preview reads a private profile without claiming it', async () => {
	const dir = mkdtempSync(join(tmpdir(), 'calcite-profiles-test-'));
	process.env.CALCITE_PROFILES_DIR = dir;
	try {
		await peekWithoutClaiming();
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

async function peekWithoutClaiming() {
	const store = await import('@/lib/profile-store');
	const made = await store.createProfile(makeSampleProfile(), 'ephemeral');
	for (let i = 0; i < 2; i++) {
		const peeked = await store.peekProfile(made.id);
		assert.equal(peeked.status, 'ok');
		if (peeked.status !== 'ok') return;
		assert.equal(peeked.meta.mode, 'ephemeral');
		assert.equal(peeked.meta.claimedAt, null);
		assert.equal(peeked.meta.tokenClaimed, false);
	}
	// The first real open still gets the edit token.
	const opened = await store.getProfile(made.id);
	assert.equal(opened.status, 'ok');
	assert.ok(opened.status === 'ok' && opened.grantedEditToken);
	assert.equal((await store.peekProfile('nothing-here-at-all')).status, 'missing');
}
