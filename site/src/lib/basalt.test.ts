import assert from 'node:assert/strict';
import { test } from 'node:test';
import { basaltComparison, samples } from './basalt';

test('the force-load comparison uses six complete trials per release and storage format', () => {
	assert.deepEqual(Object.keys(samples), ['Calcite 1.0.2 · Anvil', 'Basalt 26.4.1.3 · Anvil', 'Basalt 26.4.1.3 · BSW']);
	for (const { server, times } of basaltComparison) {
		const runs = samples[server];
		assert.equal(runs.length, 6);
		for (const run of runs) {
			assert.equal(run.length, 3);
			assert.ok(run.every(Number.isSafeInteger));
			const [loaded, saved, exit] = run;
			assert.ok(0 < loaded && loaded < saved && saved < exit, server);
		}
		for (const [i, value] of times.entries()) {
			const column = runs.map((run) => run[i]).sort((a, b) => a - b);
			assert.equal(value, (column[2] + column[3]) / 2);
		}
	}
});
