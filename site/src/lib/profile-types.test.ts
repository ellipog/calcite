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
