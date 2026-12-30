import assert from 'node:assert/strict';
import { test } from 'node:test';
import { steelBenchmarks, steelComparison, verifySteelPair } from './steelmc';

function square() {
	const build = { commit: 'a'.repeat(40), minecraft: '26.4.1', binary_sha256: 'b'.repeat(64) };
	return {
		machine: { os: 'Windows', cpu: 'Test', cores: 8, threads: 16, memory_gib: 31 }, method: 'first task',
		seed: '8500081009970950196', side: 101, passes: 4,
		servers: { calcite: build, steelmc: { ...build, version: '0.17.4+mc26.3', minecraft: '26.3' } },
		players: 0, gpu: false, minecraft_dimension: 'minecraft:overworld', center_chunk: [0, 0], steel_pregen_window: 64,
		runs: [8, 4].flatMap(workers => [8, 4, 2, 6].flatMap((time, i) => {
			const order = i % 2 ? (['calcite', 'steelmc'] as const) : (['steelmc', 'calcite'] as const);
			return order.map(server => {
				const seconds = time * (server === 'calcite' ? 1 : 2);
				return { server, pass: i + 1, workers, chunks: 10201, full_chunks: 10201, seconds, process_seconds: seconds + 1 };
			});
		})),
	};
}

test('the fresh square pairs by worker count and takes the median time before dividing', () => {
	const data = square();
	const { rows } = steelComparison(data);
	assert.deepEqual(rows.map(r => [r.workers, r.server, r.seconds, r.total]), [
		[4, 'calcite', 5, 6], [4, 'steelmc', 10, 11], [8, 'calcite', 5, 6], [8, 'steelmc', 10, 11],
	]);
	assert.equal(rows[0].rate, 10201 / 5);
	assert.equal(rows[1].rate, 10201 / 10);
	data.runs = data.runs.filter(r => r.pass !== 4);
	data.passes = 3;
	assert.equal(steelComparison(data).rows[0].seconds, 4);
});

test('incomplete pairs, duplicate passes, partial saves and invalid timings stop the build', () => {
	const missing = square();
	missing.runs.pop();
	assert.throws(() => steelComparison(missing), /Missing/);
	const repeated = square();
	repeated.runs[0] = repeated.runs[3];
	assert.throws(() => steelComparison(repeated), /Invalid/);
	for (const edit of [{ pass: 0 }, { workers: 0 }, { chunks: 10200 }, { full_chunks: 10200 },
		{ seconds: 0 }, { seconds: NaN }, { process_seconds: 1 }, { process_seconds: Infinity }]) {
		const data = square();
		Object.assign(data.runs[0], edit);
		assert.throws(() => steelComparison(data), /Invalid/);
	}
	assert.throws(() => steelComparison({ ...square(), seed: '8.5e18' }), /Invalid/);
	assert.throws(() => steelComparison({ ...square(), side: 100 }), /Invalid/);
	assert.throws(() => steelComparison({ ...square(), seed: '9223372036854775808' }), /Invalid/);
	assert.throws(() => steelComparison({ ...square(), machine: { ...square().machine, cores: 4 } }), /Invalid/);
	steelComparison({ ...square(), seed: '-9223372036854775808' });
});

test('a separate development run matches the target game and repeats the same workload', () => {
	const release = square(), port = square();
	port.servers.steelmc = { minecraft: '26.4.1', version: 'development', commit: 'c'.repeat(40), binary_sha256: 'd'.repeat(64) };
	verifySteelPair(release, port);
	for (const edit of [{ gpu: true }, { players: 1 }, { center_chunk: [0, 1] }, { minecraft_dimension: 'minecraft:the_end' }]) {
		assert.throws(() => steelComparison({ ...port, ...edit }), /Invalid/);
	}
	for (const edit of [{ passes: 5 }, { seed: '14' }, { method: 'after warm-up' }, { machine: { ...port.machine, os: 'Linux' } }, { machine: { ...port.machine, cores: 16 } }, { steel_pregen_window: 32 }]) {
		assert.throws(() => verifySteelPair(release, { ...port, ...edit }), /Mismatched/);
	}
	const wrong = structuredClone(port);
	wrong.servers.steelmc.minecraft = '26.3';
	assert.throws(() => verifySteelPair(release, wrong), /Mismatched/);
	wrong.servers.steelmc.minecraft = '26.4.1';
	wrong.servers.calcite.binary_sha256 = 'e'.repeat(64);
	assert.throws(() => verifySteelPair(release, wrong), /Mismatched/);
});

test('both published comparisons use the same square and one row per build and worker count', () => {
	const { release, port } = steelBenchmarks();
	assert.notEqual(release.file, port.file);
	assert.equal(release.chunks, port.chunks);
	assert.deepEqual(release.rows.map(r => [r.server, r.workers]), port.rows.map(r => [r.server, r.workers]));
	assert.ok(port.rows.every(r => r.minecraft === port.rows[0].minecraft));
});
