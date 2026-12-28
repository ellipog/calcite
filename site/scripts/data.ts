// Writes src/lib/data.ts, the numbers the site and the brand guide show, from bench/results and the
// light table in bench/README.md, so a new benchmark run reaches the site with `bun run data`. The
// build runs it first, so a deploy always shows what the repo has recorded.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { steelComparison, verifySteelPair } from './steelmc';
import { defaultCalciteProperties } from '../src/lib/calx-text';
import { SCENARIO_DATA, SESSION_SOURCE, scenarioDetails } from '../src/lib/scenario-source';

const read = (f: string) => JSON.parse(readFileSync(`../bench/results/${f}`, 'utf8'));
const r1 = (v: number) => Math.round(v * 10) / 10;
const short = (c: string) => String(c).slice(0, 7);

const clientFile = existsSync('../bench/results/client-linux.json') ? 'client-linux.json' : 'client-windows.json';
const client = read(clientFile), gen = read('worldgen-linux.json'), genOthers = read('others-worldgen-linux.json'), genPumpkin = read('pumpkin-worldgen-linux.json');
const packs = read('terralith-linux.json'), others = read('others-linux.json');

const disk = read('pregen-disk-linux.json');
const steelFile = 'steelmc-worldgen-windows.json', portFile = 'steelmc-26.4.1-worldgen-windows.json';
const steel = read(steelFile), port = read(portFile);

verifySteelPair(steel, port);

const readme = readFileSync('../bench/README.md', 'utf8');
const lightAt = readme.indexOf('## Light');
const lightWindows = /Windows/.test(readme.slice(lightAt));

const machine = {
	cpu: String(client.machine.cpu).replace(/^13th Gen Intel\(R\) Core\(TM\) /, ''),
	cores: client.machine.cores ?? 24,
	threads: client.machine.threads,
	memory: Math.round(client.machine.memory_gib),
	os: clientFile === 'client-linux.json' && !lightWindows ? 'Linux' : 'Windows 11 / Linux',
};

const flights: Record<string, unknown> = {};
for (const r of client.runs) {
	const f = r.flight;
	flights[String(Math.round(r.speed))] = {
		had: f.had_of_view,
		samples: f.view_samples.map(([t, p]: number[]) => [Math.round(t * 100) / 100, r1(p)]),
		blocks: r1(f.blocks_a_second),
		sent: r1(f.chunks_a_second),
		nearest: f.nearest_missing,
		forgotten: f.forgotten,
		join: { chunks: r.join.chunks, p95: r.join.client_had_95_s, all: r.join.client_had_all_s },
		mspt: { mean: r.ticks.mspt_mean, p99: r.ticks.mspt_p99, max: r.ticks.mspt_max },
		memory: { idle: r.memory_mib.idle, still: r.memory_mib.joined, peak: r.memory_mib.peak },
	};
}

const calciteRuns = (runs: Record<string, number>[]) =>
	runs.map((r) => ({
		threads: r.threads,
		cps: r1(r.chunks_per_second),
		steady: r.steady_chunks_per_second ? r1(r.steady_chunks_per_second) : null,
		cpu: Math.round(r.cpu_seconds),
		mem: Math.round(r.peak_memory_mib),
	}));
const javaRuns = (runs: Record<string, number>[]) => runs.map((r) => ({ threads: r.threads, cps: r1(r.chunks_per_second), cpu: Math.round(r.cpu_seconds) }));
const pumpkinRuns = (runs: Record<string, number>[]) =>
	runs.map((r) => ({
		threads: r.threads,
		cps: r1(r.chunks_per_second),
		cpu: Math.round(r.cpu_seconds),
		mem: Math.round(r.peak_memory_mib),
	}));

// The light table: | Workload | Vanilla | Calcite | Calcite is |
const light = [...readme.slice(lightAt).matchAll(/^\| ([^|]+?) \| ([\d.]+) ms \| ([\d.]+) ms \| ([\d.]+)× as fast \|$/gm)].map((m) => ({
	name: m[1],
	vanilla: +m[2],
	calcite: +m[3],
	x: +m[4],
}));
const lightCommit = /at commit (\w{7})/.exec(readme.slice(lightAt))?.[1] ?? '';
if (light.length < 2) throw new Error('bench/README.md: the light table moved; fix the pattern in scripts/data.ts');

const data = {
	machine,
	steelmc: { file: steelFile, ...steelComparison(steel) },
	steelmcPort: { file: portFile, ...steelComparison(port) },
	flight: { file: clientFile, commit: short(client.commit), view: client.view, seconds: client.flight_seconds, runs: flights },
	worldgen: {
		commit: short(gen.commit),
		othersCommit: short(genOthers.commit),
		pumpkinCommit: short(genPumpkin.commit),
		passes: gen.passes ?? 1,
		runs: calciteRuns(gen.runs),
		pumpkin: pumpkinRuns(genPumpkin.runs),
		pumpkinMeta: {
			version: String(genPumpkin.pumpkin.version),
			chunkloader: String(genPumpkin.chunkloader.version),
		},
		c2me: javaRuns(genOthers.servers.c2me.runs),
		paper: javaRuns(genOthers.servers.paper.runs),
		vanilla: javaRuns(genOthers.servers.vanilla.runs),
	},
	pregenDisk: { version: disk.version, overworld: diskSpace('overworld'), nether: diskSpace('the_nether'), end: diskSpace('the_end') },
	packs: {
		commit: short(packs.commit),
		othersCommit: short(others.commit),
		passes: packs.passes ?? 1,
		packs: packs.packs.map((p: { name: string; version: string }) => `${p.name} ${p.version}`),
		seed: packs.seed,
		radius: packs.measured.radius,
		warmup: packs.warmup.radius,
		chunks: packs.runs[0].chunks,
		calcite: calciteRuns(packs.runs),
		c2me: javaRuns(others.servers.c2me.runs),
		paper: javaRuns(others.servers.paper.runs),
		vanilla: javaRuns(others.servers.vanilla.runs),
		versions: {
			c2me: others.files.c2me.version.replace(/\+.*/, ''),
			paper: others.files.paper.version,
			fabric: others.files.fabric.version.replace(/,.*/, '').replace('loader ', ''),
			chunky: others.files['chunky-fabric'].version,
		},
	},
	light: { commit: lightCommit, runs: light },
	calciteProperties: calciteProperties(),
};

// The calcite.properties Calcite writes on its first start, from default_text() in
// src/server/config.calx. The download page's setup ships it with the values picked, and that page
// is regenerated where only site/ is deployed, so it can't read src/ itself.
function calciteProperties() {
	return defaultCalciteProperties(readFileSync('../src/server/config.calx', 'utf8'));
}

// The bytes a pregenerated chunk takes in a dimension, and those of the chunks made in part around
// the area, for each chunk along its edge.
function diskSpace(dimension: string) {
	const d = disk.dimensions[dimension];
	const edge = disk.squares.reduce((n: number, s: { chunks: number }) => n + 4 * Math.sqrt(s.chunks), 0);
	return {
		chunk: Math.round((d.inside_bytes + d.entities_bytes + d.poi_bytes) / d.chunks),
		edge: Math.round((d.region_bytes - d.inside_bytes) / edge),
	};
}

writeFileSync(
	'src/lib/data.ts',
	'// The numbers the site and the brand guide show, from bench/results and bench/README.md\'s light\n' +
		'// table. Made by scripts/data.ts, which the build runs; run `bun run data` after a benchmark.\n\n' +
		`export const DATA = ${JSON.stringify(data)} as const;\n`,
);
console.log('data.ts:', Object.keys(flights).join(', '), 'flights;', gen.runs.length, 'worldgen runs;', light.length, 'light workloads');

const scenarios = scenarioDetails(readFileSync(`../${SESSION_SOURCE}`, 'utf8'));
const scenarioDir = `public${SCENARIO_DATA}`;
mkdirSync(scenarioDir, { recursive: true });
for (const [id, detail] of scenarios) writeFileSync(`${scenarioDir}/${id}.json`, JSON.stringify(detail));
console.log('Scenario details:', scenarios.size);
