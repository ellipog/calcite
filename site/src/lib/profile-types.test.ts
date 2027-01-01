import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCALES } from '@/lib/i18n/config';
import { profileText } from '@/lib/i18n/profile';
import { makeSampleProfile, parseUploadedFile, validateProfile } from '@/lib/profile-types';

test('older profiles keep their shape without plugin fields', () => {
	const sample = makeSampleProfile();
	const parsed = validateProfile(sample);
	assert.ok(parsed);
	assert.equal('plugins' in parsed, false);
	assert.equal('plugin_ns' in parsed.summary, false);
	assert.equal('plugin_share' in parsed.summary, false);
	assert.ok(parsed.spikes.length > 0);
	assert.ok(parsed.spikes.every((spike) => !('plugin' in spike)));
});

test('reads plugin totals, handlers and the plugin named in a spike', () => {
	const sample = makeSampleProfile();
	const stats = { calls: 8, self_ns: 240_000, max_ns: 92_000, budget_hits: 2, faults: 1 };
	const plugins = [{
		id: 'homes', version: '1.0.0', runtime: 'native', enabled: true,
		...stats, ms_per_tick: 0.12, heap_bytes: 65_536,
		worker_calls: 4, worker_ns: 20_000, worker_budget_hits: 1, worker_faults: 0,
		handlers: [{ handler: 'command', ...stats }],
	}];
	const summary = { plugin_ns: 200_000, plugin_share: 2.5, plugin_between_ns: 40_000 };
	const spike = { plugin_ns: 125_000, plugin: 'homes', plugin_top_ns: 100_000, handler: 'command', handler_ns: 92_000 };
	const parsed = validateProfile({
		...sample,
		summary: { ...sample.summary, ...summary },
		plugins,
		ticks: [{ ...sample.ticks[0], plugin_ns: 125_000 }],
		spikes: [{ ...sample.spikes[0], ...spike }, { ...sample.spikes[0], plugin_ns: 0 }],
	});
	assert.ok(parsed);
	assert.deepEqual(parsed.plugins, plugins);
	assert.deepEqual(parsed.summary, { ...sample.summary, ...summary });
	assert.deepEqual(parsed.spikes[0], { ...sample.spikes[0], ...spike });
	assert.equal(parsed.spikes[1].plugin_ns, 0);
	assert.equal(parsed.spikes[1].plugin, undefined);
	assert.equal(parsed.ticks[0].plugin_ns, 125_000);
});

test('reads the anti-xray section, its summary and the part a spike names', () => {
	const sample = makeSampleProfile();
	const part = { id: 'repair', label: 'Blocks uncovered and fakes ended', where: 'tick', total_ns: 33_800_000, ms_per_tick: 1.69, ticks: 20, max_ns: 30_000_000 };
	const antiXray = {
		on: true, mode: 'ray', layers: 'hide ores, fake ores full, line of sight',
		ticks: 20, tick_ns: 35_800_000, tick_ms_per_tick: 1.79, tick_share: 13.26, tick_max_ns: 30_100_000,
		ray_threads_ns: 10_000_000, ray_threads_ms_per_tick: 0.5, chunk_writers_ns: 8_000_000, chunk_writers_ms_per_tick: 0.4,
		parts: [part, { ...part, id: 'watch', where: 'somewhere' }],
		counts: { chunks_hidden: 20, decoys: 300, 'bad key': 1, odd: 'x' },
		memory: { bytes: 3000, terrain_bytes_peak: 5000 },
	};
	const parsed = validateProfile({
		...sample,
		summary: { ...sample.summary, xray_ns: 35_800_000, xray_share: 130, xray_off_tick_ns: 18_000_000 },
		spikes: [{ ...sample.spikes[0], xray_ns: 30_100_000, xray_part: 'repair', xray_part_ns: 30_000_000 }],
		hide_ores: antiXray,
	});
	assert.ok(parsed?.hide_ores);
	assert.equal(parsed.hide_ores.layers, antiXray.layers);
	assert.equal(parsed.hide_ores.tick_share, 13.26);
	assert.deepEqual(parsed.hide_ores.parts[0], part);
	assert.equal(parsed.hide_ores.parts[1].where, 'tick');
	assert.deepEqual(parsed.hide_ores.counts, { chunks_hidden: 20, decoys: 300 });
	assert.deepEqual(parsed.hide_ores.memory, { bytes: 3000, terrain_bytes_peak: 5000 });
	assert.equal(parsed.summary.xray_share, 100);
	assert.equal(parsed.summary.xray_off_tick_ns, 18_000_000);
	assert.equal(parsed.spikes[0].xray_part, 'repair');
	assert.equal(parsed.spikes[0].xray_part_ns, 30_000_000);
	assert.equal('hide_ores' in validateProfile(sample)!, false);
});

test('keeps the steps and the CPU readings, and adds none to an older profile', () => {
	const sample = makeSampleProfile();
	const steps = [{ id: 'settle', phase: 'between', total_ns: 4_000_000, max_ns: 3_000_000, ticks: 12 }];
	const cpu = {
		process_ns: 9_000_000_000, ticks: 60, tick_run_ns: 700_000_000, tick_wait_ns: 90_000_000,
		quota_cpus: 1.5, quota_period_us: 100_000, periods: 30, throttled_periods: 4, throttled_us: 120_000, processors: 8, stolen_us: 40_000,
	};
	const tickCpu = { run_ns: 11_000_000, wait_ns: 2_000_000, throttled_us: 1500, stolen_us: 0 };
	const parsed = validateProfile({
		...sample,
		revision: 2,
		steps: [...steps, 'odd'],
		cpu: { ...cpu, cgroup: '/user.slice' },
		ticks: [{ ...sample.ticks[0], ...tickCpu }, sample.ticks[1]],
		spikes: [{ ...sample.spikes[0], ...tickCpu, steps: [{ id: 'settle', ns: 3_000_000, extra: 1 }] }],
	});
	assert.ok(parsed);
	assert.equal(parsed.revision, 2);
	assert.deepEqual(parsed.steps, steps);
	assert.deepEqual(parsed.cpu, cpu);
	assert.deepEqual(parsed.ticks[0], { ...sample.ticks[0], ...tickCpu });
	assert.equal('run_ns' in parsed.ticks[1], false);
	assert.deepEqual(parsed.spikes[0], { ...sample.spikes[0], ...tickCpu, steps: [{ id: 'settle', ns: 3_000_000 }] });
	assert.deepEqual(validateProfile({ ...sample, cpu: { process_ns: 5, quota_cpus: 'odd' } })?.cpu, { process_ns: 5 });
	const older = validateProfile(sample);
	assert.ok(older);
	for (const key of ['revision', 'steps', 'cpu']) assert.equal(key in older, false);
});

test('keeps the chunk figures, and adds none to an older profile', () => {
	const sample = makeSampleProfile();
	const work = [{ id: 'read', total: 12, ticks: 3, max: 9 }, { id: 'asked', mean: 2.5, max: 40 }];
	const parsed = validateProfile({ ...sample, chunk_work: [{ ...work[0], extra: 1 }, 'odd', work[1]], spikes: [{ ...sample.spikes[0], c: [9, 'odd'] }] });
	assert.deepEqual(parsed?.chunk_work, work);
	assert.deepEqual(parsed?.spikes[0].c, [9, 0]);
	const older = validateProfile(sample)!;
	assert.equal('chunk_work' in older || 'c' in older.spikes[0], false);
});

test("keeps the p95 of a type's calls, and adds none to an older profile", () => {
	const sample = makeSampleProfile();
	const row = { type: 'minecraft:zombie', dim: 'minecraft:overworld', total_ns: 6_000_000, calls: 100, max_ns: 1_000_000, count: 5 };
	const fn = { id: 'pack:tick', total_ns: 200_000, calls: 10, max_ns: 30_000 };
	const parsed = validateProfile({ ...sample, revision: 5, entities: [{ ...row, p95_ns: 90_000 }, row], block_entities: [{ ...row, p95_ns: 80_000 }], functions: [{ ...fn, p95_ns: 25_000 }, fn] });
	assert.ok(parsed);
	assert.deepEqual(parsed.entities.map((e) => e.p95_ns), [90_000, undefined]);
	assert.equal('p95_ns' in parsed.entities[1], false);
	assert.equal(parsed.block_entities[0].p95_ns, 80_000);
	assert.deepEqual(parsed.functions.map((f) => f.p95_ns), [25_000, undefined]);
});

test('keeps what the pools did and what ticks waited for, and adds none to an older profile', () => {
	const sample = makeSampleProfile();
	const pools = [
		{ id: 'packets', threads: 7, run_ns: 3_000_000_000, wait_ns: 20_000_000, idle_ns: 4_000_000_000, queue_mean: 2.5, queue_max: 40 },
		{ id: 'light', queue_mean: 0, queue_max: 0 },
	];
	const waits = [{ id: 'chunk', total_ns: 80_000_000, max_ns: 60_000_000, times: 3 }];
	const parsed = validateProfile({
		...sample,
		revision: 4,
		pools: [{ ...pools[0], names: ['calcite-gen-0'] }, 'odd', { ...pools[1], run_ns: 'odd' }],
		chunks_away: { mean: 281.94, max: 529, extra: 1 },
		waits: [...waits, 7],
		spikes: [{ ...sample.spikes[0], waits: [{ id: 'chunk', ns: 60_000_000, extra: 1 }] }],
	});
	assert.ok(parsed);
	assert.deepEqual(parsed.pools, pools);
	assert.deepEqual(parsed.waits, waits);
	assert.deepEqual(parsed.chunks_away, { mean: 281.94, max: 529 });
	assert.deepEqual(parsed.spikes[0], { ...sample.spikes[0], waits: [{ id: 'chunk', ns: 60_000_000 }] });
	const older = validateProfile(sample);
	assert.ok(older);
	for (const key of ['pools', 'chunks_away', 'waits']) assert.equal(key in older || key in older.spikes[0], false);
});

test('opens a profile with steps from a system without the CPU readings', () => {
	const sample = makeSampleProfile();
	const steps = [{ id: 'services', phase: 'other', total_ns: 9_000_000, max_ns: 4_000_000, ticks: 60 }];
	const parsed = validateProfile({
		...sample,
		revision: 2,
		steps,
		spikes: [{ ...sample.spikes[0], steps: [{ id: 'services', ns: 4_000_000 }] }],
	});
	assert.ok(parsed);
	assert.deepEqual(parsed.steps, steps);
	assert.equal('cpu' in parsed, false);
	assert.deepEqual(parsed.ticks, sample.ticks);
	for (const row of [...parsed.ticks, ...parsed.spikes]) {
		for (const key of ['run_ns', 'wait_ns', 'throttled_us', 'stolen_us']) assert.equal(key in row, false);
	}
});

test('keeps what the server ran with, drops what no server writes, and adds none to an older profile', () => {
	const sample = makeSampleProfile();
	const run = {
		build: { mode: 'release', commit: '0123456789abcdef0123456789abcdef01234567', branch: 'main', changed: false, built_at: 1_766_000_000_000, calx_version: '0.1.0', calx_commit: 'fedcba9' },
		cpu_model: 'AMD EPYC 7763 64-Core Processor',
		container: true,
		pools: [{ id: 'generators', threads: 7, per_dimension: true }],
		settings: { 'sync-chunk-writes': true, 'chunk-send-multiplier': 1.1, 'region-file-compression': 'lz4' },
		game_rules: { random_tick_speed: 3, spawn_mobs: false },
		packs: ['vanilla'],
		other_packs: 2,
	};
	const parsed = validateProfile({
		...sample,
		revision: 3,
		server: {
			...sample.server,
			...run,
			build: { ...run.build, path: '/srv/world' },
			settings: { ...run.settings, motd: 'Come and play!', 'Bad key': 1, list: [1] },
			game_rules: { ...run.game_rules, odd: null },
			packs: ['vanilla', 'file/mine.zip', 4],
		},
	});
	assert.deepEqual(parsed?.server, { ...sample.server, ...run });
	const older = validateProfile(sample);
	assert.ok(older);
	for (const key of Object.keys(run)) assert.equal(key in older.server, false);
});

test('the profile viewer explains ZIP errors in the selected language', async () => {
	const broken = new File([new Uint8Array([0x50, 0x4b, 3, 4])], 'perf.zip');
	for (const locale of LOCALES) {
		const message = profileText(locale).zipError;
		assert.match(message, /server\/profile\.json/);
		assert.doesNotMatch(message, /ticks\.csv/);
		await assert.rejects(parseUploadedFile(broken, locale), { message });
	}
});

test('the same invalid JSON gives the same Bokmål error inside a /perf ZIP', async () => {
	// A stored server/profile.json containing only an opening brace.
	const archive = Buffer.from('UEsDBBQAAAAAAAAAIQA5R9UVAQAAAAEAAAATAAAAc2VydmVyL3Byb2ZpbGUuanNvbntQSwECFAMUAAAAAAAAACEAOUfVFQEAAAABAAAAEwAAAAAAAAAAAAAAgAEAAAAAc2VydmVyL3Byb2ZpbGUuanNvblBLBQYAAAAAAQABAEEAAAAyAAAAAAA=', 'base64');
	for (const file of [new File(['{'], 'profile.json'), new File([archive], 'perf.zip')]) {
		await assert.rejects(parseUploadedFile(file, 'nb'), { message: 'Filen inneholder ikke gyldig JSON.' });
	}
});
