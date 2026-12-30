import { read } from './repo';

// The fresh square starts at the origin. The Linux suite starts after a warm-up,
// far from spawn. Mixing either the samples or the medians would change both tests.
type Server = 'calcite' | 'steelmc';
type Run = {
	server: Server;
	pass: number;
	workers: number;
	chunks: number;
	full_chunks: number;
	seconds: number;
	process_seconds: number;
};
type Build = { commit: string; minecraft: string; binary_sha256: string; version?: string };
type Square = {
	seed: string;
	method: string;
	side: number;
	passes: number;
	players: number;
	gpu: boolean;
	center_chunk: number[];
	minecraft_dimension: string;
	steel_pregen_window: number;
	machine: { cpu: string; os: string; cores: number; threads: number; memory_gib: number };
	servers: Record<Server, Build>;
	runs: Run[];
};

// Both panels share a caption. A change of machine, workload or Calcite build makes it misleading.
export function verifySteelPair(release: Square, port: Square) {
	const a = release.servers, b = port.servers;
	const workers = (s: Square) => [...new Set(s.runs.map(r => r.workers))].sort((x, y) => x - y).join(',');
	if (release.machine.cpu !== port.machine.cpu || release.machine.os !== port.machine.os
		|| release.machine.cores !== port.machine.cores || release.machine.threads !== port.machine.threads
		|| release.machine.memory_gib !== port.machine.memory_gib || release.method !== port.method
		|| release.seed !== port.seed || release.side !== port.side || release.passes !== port.passes
		|| workers(release) !== workers(port) || release.steel_pregen_window !== port.steel_pregen_window
		|| a.calcite.commit !== b.calcite.commit || a.calcite.binary_sha256 !== b.calcite.binary_sha256
		|| a.calcite.minecraft !== b.calcite.minecraft || b.steelmc.minecraft !== b.calcite.minecraft
		|| a.steelmc.version !== '0.17.4+mc26.3' || a.steelmc.minecraft !== '26.3'
		|| a.steelmc.commit === b.steelmc.commit) {
		throw new Error('Mismatched SteelMC comparisons');
	}
}

function median(values: number[]) {
	const sorted = values.toSorted((a, b) => a - b);
	const half = Math.floor(sorted.length / 2);
	return (sorted[half] + sorted[sorted.length - 1 - half]) / 2;
}

export function steelComparison(record: Square) {
	const { side, passes, seed, machine, servers, runs } = record;
	const chunks = side * side;
	if (!machine.cpu.trim() || !machine.os.trim() || !record.method.trim()
		|| !Number.isSafeInteger(machine.cores) || machine.cores < 1
		|| !Number.isSafeInteger(machine.threads) || machine.threads < machine.cores
		|| !Number.isFinite(machine.memory_gib) || machine.memory_gib <= 0
		|| record.gpu !== false || record.players !== 0 || record.minecraft_dimension !== 'minecraft:overworld'
		|| record.center_chunk.length !== 2 || record.center_chunk.some(n => n !== 0)
		|| !Number.isSafeInteger(record.steel_pregen_window) || record.steel_pregen_window < 1
		|| ![servers.calcite, servers.steelmc].every(b => /^[a-f0-9]{40}$/.test(b.commit) && /^[a-f0-9]{64}$/.test(b.binary_sha256))
		|| !Number.isSafeInteger(side) || side < 9 || side % 2 !== 1 || !Number.isSafeInteger(chunks)
		|| !Number.isSafeInteger(passes) || passes < 3 || typeof seed !== 'string' || !/^-?\d+$/.test(seed)
		|| BigInt.asIntN(64, BigInt(seed)) !== BigInt(seed) || !runs.length) {
		throw new Error('Invalid SteelMC benchmark settings');
	}
	const seen = new Set<string>();
	for (const r of runs) {
		const key = [r.server, r.workers, r.pass].join('/');
		if ((r.server !== 'calcite' && r.server !== 'steelmc') || seen.has(key)
			|| !Number.isSafeInteger(r.workers) || r.workers < 1 || r.workers > machine.cores || !Number.isSafeInteger(r.pass) || r.pass < 1 || r.pass > passes
			|| r.chunks !== chunks || r.full_chunks !== chunks || !Number.isFinite(r.seconds) || r.seconds <= 0
			|| !Number.isFinite(r.process_seconds) || r.process_seconds < r.seconds) {
			throw new Error(`Invalid SteelMC benchmark run ${key}`);
		}
		seen.add(key);
	}
	const rows = [...new Set(runs.map(r => r.workers))].sort((a, b) => a - b).flatMap(workers => {
		return (['calcite', 'steelmc'] as const).map(server => {
			const samples = runs.filter(r => r.workers === workers && r.server === server);
			if (samples.length !== passes) throw new Error(`Missing ${server} run at ${workers} workers`);
			const seconds = median(samples.map(r => r.seconds));
			return {
				server, workers, seconds, total: median(samples.map(r => r.process_seconds)),
				rate: chunks / seconds, minecraft: servers[server].minecraft, commit: servers[server].commit,
			};
		});
	});
	return { chunks, passes, machine: { cpu: machine.cpu, os: machine.os }, rows };
}

// Only the benchmarks page needs these samples. Read them while building its static pages.
export function steelBenchmarks() {
	const file = 'steelmc-worldgen-windows.json', portFile = 'steelmc-26.4.1-worldgen-windows.json';
	const release: Square = JSON.parse(read(`bench/results/${file}`));
	const port: Square = JSON.parse(read(`bench/results/${portFile}`));
	verifySteelPair(release, port);
	return {
		release: { file, ...steelComparison(release) },
		port: { file: portFile, ...steelComparison(port) },
	};
}
