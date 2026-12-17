import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeSampleProfile, validateProfile } from '@/lib/profile-types';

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
		counts: { chunks_hidden: 20, fake_ores: 300, 'bad key': 1, odd: 'x' },
		memory: { bytes: 3000, terrain_bytes_peak: 5000 },
	};
	const parsed = validateProfile({
		...sample,
		summary: { ...sample.summary, xray_ns: 35_800_000, xray_share: 130, xray_off_tick_ns: 18_000_000 },
		spikes: [{ ...sample.spikes[0], xray_ns: 30_100_000, xray_part: 'repair', xray_part_ns: 30_000_000 }],
		anti_xray: antiXray,
	});
	assert.ok(parsed?.anti_xray);
	assert.equal(parsed.anti_xray.layers, antiXray.layers);
	assert.equal(parsed.anti_xray.tick_share, 13.26);
	assert.deepEqual(parsed.anti_xray.parts[0], part);
	assert.equal(parsed.anti_xray.parts[1].where, 'tick');
	assert.deepEqual(parsed.anti_xray.counts, { chunks_hidden: 20, fake_ores: 300 });
	assert.deepEqual(parsed.anti_xray.memory, { bytes: 3000, terrain_bytes_peak: 5000 });
	assert.equal(parsed.summary.xray_share, 100);
	assert.equal(parsed.summary.xray_off_tick_ns, 18_000_000);
	assert.equal(parsed.spikes[0].xray_part, 'repair');
	assert.equal(parsed.spikes[0].xray_part_ns, 30_000_000);
	assert.equal('anti_xray' in validateProfile(sample)!, false);
});
