// Schema, validation, diagnostics, diffing, ZIP/JSON loading, and sample data for `calcite-profile` v1.

export const PHASE_ORDER = [
	'entities',
	'block_entities',
	'chunks',
	'block_ticks',
	'block_events',
	'functions',
	'network',
	'persistence',
	'scheduled',
	'between',
	'other',
] as const;

// Canonical phase index order emitted in `ticks[i].p` by `src/server/profiler.calx`.
export const TICK_PHASE_IDS = [
	'between',
	'scheduled',
	'functions',
	'block_ticks',
	'chunks',
	'block_events',
	'entities',
	'block_entities',
	'network',
	'persistence',
	'other',
] as const;

export type PhaseId = (typeof TICK_PHASE_IDS)[number];

export interface PhaseMeta {
	id: PhaseId;
	label: string;
	short: string;
	// Palette anchored in Calcite's cobalt/blue/ink spectrum (with high contrast on #f8f8f5 paper).
	color: string;
}

export const PHASE_META: Record<PhaseId, PhaseMeta> = {
	entities: { id: 'entities', label: 'Entities', short: 'Entities', color: '#1838d0' },
	block_entities: { id: 'block_entities', label: 'Block Entities', short: 'Block Ent.', color: '#006e7a' },
	chunks: { id: 'chunks', label: 'Chunk Ticking', short: 'Chunks', color: '#0868c8' },
	block_ticks: { id: 'block_ticks', label: 'Block & Fluid Ticks', short: 'Blocks', color: '#3d3bc9' },
	block_events: { id: 'block_events', label: 'Block Events', short: 'Events', color: '#5373e6' },
	functions: { id: 'functions', label: 'Datapack Functions', short: 'Functions', color: '#1a2766' },
	network: { id: 'network', label: 'Network & Packets', short: 'Network', color: '#4a5689' },
	persistence: { id: 'persistence', label: 'Saving & Journal', short: 'Saving', color: '#9c2c2c' },
	scheduled: { id: 'scheduled', label: 'Scheduled Tasks', short: 'Scheduled', color: '#6b77ab' },
	between: { id: 'between', label: 'Between Ticks', short: 'Between', color: '#8e98c4' },
	other: { id: 'other', label: 'Other', short: 'Other', color: '#c4cae3' },
};

export const FLAG_SPIKE = 1;
export const FLAG_AUTOSAVE = 2;
export const FLAG_JOURNAL = 4;
export const FLAG_PAUSED = 8;

export interface ProfileServer {
	brand: string;
	mc_version: string;
	calcite_commit: string;
	calcite_tag: string;
	os: string;
	arch: string;
	cpus: number;
	tick_rate: number;
	view_distance: number;
	sim_distance: number;
	chunk_workers: number;
	players: number;
	max_players: number;
	cpu_pct: number;
	rss_bytes: number;
	memory_limit_bytes: number;
	uptime_ms: number;
}

export interface ProfileSummary {
	tps_avg: number;
	tps_5s: number;
	tps_1m: number;
	tps_5m: number;
	tps_15m: number;
	mspt_mean: number;
	mspt_min: number;
	mspt_p50: number;
	mspt_p95: number;
	mspt_p99: number;
	mspt_max: number;
	spike_count: number;
	spike_threshold_ms: number;
	total_work_ns: number;
}

export interface ProfilePhase {
	id: string;
	label: string;
	total_ns: number;
	max_ns: number;
	ticks: number;
}

export interface ProfileTreeNode {
	name: string;
	total_ns: number;
	self_ns: number;
	calls: number;
	max_ns: number;
	children: ProfileTreeNode[];
}

export interface ProfileEntityRow {
	type: string;
	dim: string;
	total_ns: number;
	calls: number;
	max_ns: number;
	count: number;
}

export interface ProfileFunctionRow {
	id: string;
	total_ns: number;
	calls: number;
	max_ns: number;
}

export interface ProfileChunkRow {
	dim: string;
	x: number;
	z: number;
	total_ns: number;
	entities_ns: number;
	be_ns: number;
	chunk_ns: number;
	entities: number;
	block_entities: number;
}

export interface ProfileDimRow {
	id: string;
	loaded_chunks: number;
	ticking_chunks: number;
	entities: number;
	block_entities: number;
	pending_block_ticks: number;
	pending_fluid_ticks: number;
	chunks_away: number;
}

export interface ProfileWorldgen {
	strongholds_ns: number;
	starts_ns: number;
	biomes_ns: number;
	terrain_ns: number;
	features_ns: number;
	finish_ns: number;
}

export interface ProfileTick {
	t: number;
	ns: number;
	flags: number;
	p: number[];
}

export interface ProfileSpike {
	t: number;
	at_ms: number;
	ns: number;
	flags: number;
	dominant: string;
	p: number[];
}

export interface CalciteProfile {
	format: 'calcite-profile';
	version: 1;
	created_at: number;
	duration_ms: number;
	tick_count: number;
	kept_ticks: number;
	first_tick: number;
	only_ticks_over_ms: number;
	server: ProfileServer;
	summary: ProfileSummary;
	phases: ProfilePhase[];
	tree: ProfileTreeNode;
	entities: ProfileEntityRow[];
	block_entities: ProfileEntityRow[];
	functions: ProfileFunctionRow[];
	chunks: ProfileChunkRow[];
	dimensions: ProfileDimRow[];
	worldgen: ProfileWorldgen;
	ticks: ProfileTick[];
	spikes: ProfileSpike[];
}

export type ProfileMode = 'ephemeral' | 'shared' | 'local';

export interface HostedProfileEnvelope {
	id: string;
	mode: 'ephemeral' | 'shared';
	created_at: number;
	expires_at: number;
	claimed_at: number | null;
	edit_token?: string;
	profile: CalciteProfile;
}

function isObj(v: unknown): v is Record<string, unknown> {
	return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function num(v: unknown, fallback = 0): number {
	return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function str(v: unknown, fallback = '', max = 256): string {
	return typeof v === 'string' ? v.slice(0, max) : fallback;
}

function sanitizeTree(raw: unknown, depth = 0): ProfileTreeNode {
	if (!isObj(raw) || depth > 12) {
		return { name: 'tick', total_ns: 0, self_ns: 0, calls: 0, max_ns: 0, children: [] };
	}
	const rawKids = Array.isArray(raw.children) ? raw.children.slice(0, 128) : [];
	return {
		name: str(raw.name, 'unknown', 160),
		total_ns: Math.max(0, num(raw.total_ns)),
		self_ns: Math.max(0, num(raw.self_ns)),
		calls: Math.max(0, Math.floor(num(raw.calls))),
		max_ns: Math.max(0, num(raw.max_ns)),
		children: rawKids.map((c) => sanitizeTree(c, depth + 1)),
	};
}

function sanitizePhasesArr(raw: unknown): number[] {
	const arr = Array.isArray(raw) ? raw : [];
	const out: number[] = [];
	for (let i = 0; i < TICK_PHASE_IDS.length; i++) {
		out.push(Math.max(0, num(arr[i])));
	}
	return out;
}

/** Validates and strips any unknown fields from a raw parsed JSON value. Returns null if invalid. */
export function validateProfile(raw: unknown): CalciteProfile | null {
	if (!isObj(raw)) return null;
	if (raw.format !== 'calcite-profile' || raw.version !== 1) return null;
	if (!isObj(raw.server) || !isObj(raw.summary)) return null;

	const srv = raw.server;
	const sum = raw.summary;
	const wg = isObj(raw.worldgen) ? raw.worldgen : {};

	const phases: ProfilePhase[] = (Array.isArray(raw.phases) ? raw.phases.slice(0, 20) : [])
		.filter(isObj)
		.map((p) => ({
			id: str(p.id, 'other', 48),
			label: str(p.label, str(p.id, 'Other', 48), 64),
			total_ns: Math.max(0, num(p.total_ns)),
			max_ns: Math.max(0, num(p.max_ns)),
			ticks: Math.max(0, Math.floor(num(p.ticks))),
		}));

	const mapEntities = (list: unknown): ProfileEntityRow[] =>
		(Array.isArray(list) ? list.slice(0, 300) : []).filter(isObj).map((e) => ({
			type: str(e.type, 'unknown', 128),
			dim: str(e.dim, 'minecraft:overworld', 128),
			total_ns: Math.max(0, num(e.total_ns)),
			calls: Math.max(0, Math.floor(num(e.calls))),
			max_ns: Math.max(0, num(e.max_ns)),
			count: Math.max(0, Math.floor(num(e.count))),
		}));

	const functions: ProfileFunctionRow[] = (Array.isArray(raw.functions) ? raw.functions.slice(0, 300) : [])
		.filter(isObj)
		.map((f) => ({
			id: str(f.id, 'unknown', 160),
			total_ns: Math.max(0, num(f.total_ns)),
			calls: Math.max(0, Math.floor(num(f.calls))),
			max_ns: Math.max(0, num(f.max_ns)),
		}));

	const chunks: ProfileChunkRow[] = (Array.isArray(raw.chunks) ? raw.chunks.slice(0, 400) : [])
		.filter(isObj)
		.map((c) => ({
			dim: str(c.dim, 'minecraft:overworld', 128),
			x: Math.floor(num(c.x)),
			z: Math.floor(num(c.z)),
			total_ns: Math.max(0, num(c.total_ns)),
			entities_ns: Math.max(0, num(c.entities_ns)),
			be_ns: Math.max(0, num(c.be_ns)),
			chunk_ns: Math.max(0, num(c.chunk_ns)),
			entities: Math.max(0, Math.floor(num(c.entities))),
			block_entities: Math.max(0, Math.floor(num(c.block_entities))),
		}));

	const dimensions: ProfileDimRow[] = (Array.isArray(raw.dimensions) ? raw.dimensions.slice(0, 32) : [])
		.filter(isObj)
		.map((d) => ({
			id: str(d.id, 'minecraft:overworld', 128),
			loaded_chunks: Math.max(0, Math.floor(num(d.loaded_chunks))),
			ticking_chunks: Math.max(0, Math.floor(num(d.ticking_chunks))),
			entities: Math.max(0, Math.floor(num(d.entities))),
			block_entities: Math.max(0, Math.floor(num(d.block_entities))),
			pending_block_ticks: Math.max(0, Math.floor(num(d.pending_block_ticks))),
			pending_fluid_ticks: Math.max(0, Math.floor(num(d.pending_fluid_ticks))),
			chunks_away: Math.max(0, Math.floor(num(d.chunks_away))),
		}));

	const ticks: ProfileTick[] = (Array.isArray(raw.ticks) ? raw.ticks.slice(0, 8000) : [])
		.filter(isObj)
		.map((t) => ({
			t: Math.floor(num(t.t)),
			ns: Math.max(0, num(t.ns)),
			flags: Math.floor(num(t.flags)) & 0xff,
			p: sanitizePhasesArr(t.p),
		}));

	const spikes: ProfileSpike[] = (Array.isArray(raw.spikes) ? raw.spikes.slice(0, 128) : [])
		.filter(isObj)
		.map((sp) => ({
			t: Math.floor(num(sp.t)),
			at_ms: Math.floor(num(sp.at_ms)),
			ns: Math.max(0, num(sp.ns)),
			flags: Math.floor(num(sp.flags)) & 0xff,
			dominant: str(sp.dominant, 'other', 48),
			p: sanitizePhasesArr(sp.p),
		}));

	return {
		format: 'calcite-profile',
		version: 1,
		created_at: Math.floor(num(raw.created_at, Date.now())),
		duration_ms: Math.max(0, num(raw.duration_ms)),
		tick_count: Math.max(0, Math.floor(num(raw.tick_count))),
		kept_ticks: Math.max(0, Math.floor(num(raw.kept_ticks, num(raw.tick_count)))),
		first_tick: Math.floor(num(raw.first_tick)),
		only_ticks_over_ms: Math.max(0, num(raw.only_ticks_over_ms)),
		server: {
			brand: str(srv.brand, 'calcite', 32),
			mc_version: str(srv.mc_version, 'unknown', 32),
			calcite_commit: str(srv.calcite_commit, 'dev', 32),
			calcite_tag: str(srv.calcite_tag, '', 64),
			os: str(srv.os, 'unknown', 32),
			arch: str(srv.arch, 'unknown', 32),
			cpus: Math.max(1, Math.floor(num(srv.cpus, 1))),
			tick_rate: Math.max(0.1, num(srv.tick_rate, 20)),
			view_distance: Math.max(0, Math.floor(num(srv.view_distance, 10))),
			sim_distance: Math.max(0, Math.floor(num(srv.sim_distance, 10))),
			chunk_workers: Math.max(0, Math.floor(num(srv.chunk_workers))),
			players: Math.max(0, Math.floor(num(srv.players))),
			max_players: Math.max(0, Math.floor(num(srv.max_players, 20))),
			cpu_pct: Math.max(0, Math.min(100, num(srv.cpu_pct))),
			rss_bytes: Math.max(0, num(srv.rss_bytes)),
			memory_limit_bytes: Math.max(0, num(srv.memory_limit_bytes)),
			uptime_ms: Math.max(0, num(srv.uptime_ms)),
		},
		summary: {
			tps_avg: Math.max(0, num(sum.tps_avg)),
			tps_5s: Math.max(0, num(sum.tps_5s)),
			tps_1m: Math.max(0, num(sum.tps_1m)),
			tps_5m: Math.max(0, num(sum.tps_5m)),
			tps_15m: Math.max(0, num(sum.tps_15m)),
			mspt_mean: Math.max(0, num(sum.mspt_mean)),
			mspt_min: Math.max(0, num(sum.mspt_min)),
			mspt_p50: Math.max(0, num(sum.mspt_p50)),
			mspt_p95: Math.max(0, num(sum.mspt_p95)),
			mspt_p99: Math.max(0, num(sum.mspt_p99)),
			mspt_max: Math.max(0, num(sum.mspt_max)),
			spike_count: Math.max(0, Math.floor(num(sum.spike_count))),
			spike_threshold_ms: Math.max(1, num(sum.spike_threshold_ms, 50)),
			total_work_ns: Math.max(0, num(sum.total_work_ns)),
		},
		phases,
		tree: sanitizeTree(raw.tree),
		entities: mapEntities(raw.entities),
		block_entities: mapEntities(raw.block_entities),
		functions,
		chunks,
		dimensions,
		worldgen: {
			strongholds_ns: Math.max(0, num(wg.strongholds_ns)),
			starts_ns: Math.max(0, num(wg.starts_ns)),
			biomes_ns: Math.max(0, num(wg.biomes_ns)),
			terrain_ns: Math.max(0, num(wg.terrain_ns)),
			features_ns: Math.max(0, num(wg.features_ns)),
			finish_ns: Math.max(0, num(wg.finish_ns)),
		},
		ticks,
		spikes,
	};
}

export function shortId(id: string): string {
	return id.startsWith('minecraft:') ? id.slice('minecraft:'.length) : id;
}

export function fmtMs(ns: number): string {
	const ms = ns / 1e6;
	if (ms >= 100) return `${ms.toFixed(1)} ms`;
	if (ms >= 1) return `${ms.toFixed(2)} ms`;
	if (ms >= 0.01) return `${ms.toFixed(3)} ms`;
	return `${(ns / 1e3).toFixed(1)} us`;
}

export function fmtRam(bytes: number): string {
	if (!bytes) return '0 MB';
	const mib = bytes / (1024 * 1024);
	if (mib < 1024) return `${Math.round(mib)} MB`;
	return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function fmtDuration(ms: number): string {
	const s = Math.floor(ms / 1000);
	if (s < 60) return `${s}s`;
	if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
	if (s < 86400) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
	return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`;
}

export interface DiagnosticFinding {
	severity: 'high' | 'medium' | 'info';
	title: string;
	detail: string;
	actionCmd?: string;
}

/** Extracts factual bottleneck findings directly from measured profile numbers. */
export function analyzeProfile(p: CalciteProfile): DiagnosticFinding[] {
	const findings: DiagnosticFinding[] = [];
	const ticks = Math.max(1, p.kept_ticks || p.tick_count || 1);
	const budgetMs = 1000 / Math.max(1, p.server.tick_rate || 20);
	const totalNs = p.summary.total_work_ns || p.phases.reduce((a, b) => a + b.total_ns, 0) || 1;

	// Dominant tick phase
	const sortedPhases = [...p.phases].sort((a, b) => b.total_ns - a.total_ns);
	if (sortedPhases[0] && sortedPhases[0].total_ns > 0) {
		const top = sortedPhases[0];
		const share = (top.total_ns / totalNs) * 100;
		const perTickMs = top.total_ns / 1e6 / ticks;
		if (share >= 35 && perTickMs >= 2) {
			findings.push({
				severity: perTickMs >= budgetMs * 0.5 ? 'high' : 'medium',
				title: `${top.label}: ${share.toFixed(0)}% of tick work`,
				detail: `${perTickMs.toFixed(2)} ms/tick average (peak ${(top.max_ns / 1e6).toFixed(2)} ms).`,
			});
		}
	}

	// Hottest entity type
	if (p.entities.length > 0) {
		const top = p.entities[0];
		const perTickMs = top.total_ns / 1e6 / ticks;
		const share = (top.total_ns / totalNs) * 100;
		if (share >= 18 && perTickMs >= 1) {
			const usPerCall = top.calls > 0 ? top.total_ns / 1e3 / top.calls : 0;
			findings.push({
				severity: perTickMs >= budgetMs * 0.35 ? 'high' : 'medium',
				title: `${shortId(top.type)} takes ${perTickMs.toFixed(2)} ms/tick`,
				detail: `${share.toFixed(1)}% of tick work across ${top.count || Math.round(top.calls / ticks)} entities in ${shortId(top.dim)} (${usPerCall.toFixed(1)} us/tick each).`,
			});
		}
	}

	// Hottest block entity type
	if (p.block_entities.length > 0) {
		const top = p.block_entities[0];
		const perTickMs = top.total_ns / 1e6 / ticks;
		const share = (top.total_ns / totalNs) * 100;
		if (share >= 15 && perTickMs >= 1) {
			findings.push({
				severity: perTickMs >= budgetMs * 0.3 ? 'high' : 'medium',
				title: `${shortId(top.type)} takes ${perTickMs.toFixed(2)} ms/tick`,
				detail: `${share.toFixed(1)}% of tick work across ${top.count} active tickers in ${shortId(top.dim)}.`,
			});
		}
	}

	// Spatial chunk hotspot
	if (p.chunks.length > 0) {
		const hot = p.chunks[0];
		const chunkShare = (hot.total_ns / totalNs) * 100;
		const perTickMs = hot.total_ns / 1e6 / ticks;
		if (chunkShare >= 15 && perTickMs >= 1) {
			const bx = hot.x * 16 + 8;
			const bz = hot.z * 16 + 8;
			findings.push({
				severity: chunkShare >= 35 ? 'high' : 'medium',
				title: `Hot chunk (${hot.x}, ${hot.z}) in ${shortId(hot.dim)}`,
				detail: `${chunkShare.toFixed(1)}% of tick work (${perTickMs.toFixed(2)} ms/tick), ${hot.entities} entities, ${hot.block_entities} block entities.`,
				actionCmd: `/execute in ${hot.dim} run tp @s ${bx} 100 ${bz}`,
			});
		}
	}

	// Spikes
	const overBudget = p.ticks.filter((t) => t.ns / 1e6 >= budgetMs);
	if (overBudget.length > 0) {
		const worst = overBudget.reduce((a, b) => (b.ns > a.ns ? b : a), overBudget[0]);
		const autosaves = overBudget.filter((t) => (t.flags & FLAG_AUTOSAVE) !== 0).length;
		const extra = autosaves > 0 ? ` (${autosaves} coincided with autosave)` : '';
		findings.push({
			severity: worst.ns / 1e6 >= budgetMs * 2 ? 'high' : 'medium',
			title: `${overBudget.length} tick${overBudget.length === 1 ? '' : 's'} exceeded ${budgetMs.toFixed(0)} ms`,
			detail: `Worst tick #${worst.t} took ${(worst.ns / 1e6).toFixed(1)} ms${extra}.`,
		});
	}

	if (findings.length === 0) {
		findings.push({
			severity: 'info',
			title: `Healthy tick budget (${p.summary.mspt_mean.toFixed(2)} ms avg)`,
			detail: `Using ${((p.summary.mspt_mean / budgetMs) * 100).toFixed(1)}% of the ${budgetMs.toFixed(0)} ms tick budget with p99 at ${p.summary.mspt_p99.toFixed(2)} ms.`,
		});
	}

	return findings.slice(0, 5);
}

export interface DiffRow {
	key: string;
	label: string;
	baseMs: number;
	headMs: number;
	deltaMs: number;
	pct: number;
}

export interface ProfileDiff {
	msptMeanDelta: number;
	msptP95Delta: number;
	msptP99Delta: number;
	msptMaxDelta: number;
	tpsDelta: number;
	rssDelta: number;
	phases: DiffRow[];
	entities: DiffRow[];
	blockEntities: DiffRow[];
}

export function diffProfiles(base: CalciteProfile, head: CalciteProfile): ProfileDiff {
	const bt = Math.max(1, base.kept_ticks || base.tick_count || 1);
	const ht = Math.max(1, head.kept_ticks || head.tick_count || 1);

	const phaseMap = new Map<string, { label: string; b: number; h: number }>();
	for (const p of base.phases) phaseMap.set(p.id, { label: p.label, b: p.total_ns / 1e6 / bt, h: 0 });
	for (const p of head.phases) {
		const cur = phaseMap.get(p.id) ?? { label: p.label, b: 0, h: 0 };
		cur.h = p.total_ns / 1e6 / ht;
		phaseMap.set(p.id, cur);
	}
	const toRows = (m: Map<string, { label: string; b: number; h: number }>): DiffRow[] =>
		[...m.entries()]
			.map(([key, v]) => {
				const deltaMs = v.h - v.b;
				const pct = v.b > 0.001 ? (deltaMs / v.b) * 100 : v.h > 0.001 ? 100 : 0;
				return { key, label: v.label, baseMs: v.b, headMs: v.h, deltaMs, pct };
			})
			.sort((a, b) => Math.abs(b.deltaMs) - Math.abs(a.deltaMs));

	const entMap = new Map<string, { label: string; b: number; h: number }>();
	for (const e of base.entities) {
		const k = `${e.dim}|${e.type}`;
		entMap.set(k, { label: `${shortId(e.type)} (${shortId(e.dim)})`, b: e.total_ns / 1e6 / bt, h: 0 });
	}
	for (const e of head.entities) {
		const k = `${e.dim}|${e.type}`;
		const cur = entMap.get(k) ?? { label: `${shortId(e.type)} (${shortId(e.dim)})`, b: 0, h: 0 };
		cur.h = e.total_ns / 1e6 / ht;
		entMap.set(k, cur);
	}

	const beMap = new Map<string, { label: string; b: number; h: number }>();
	for (const e of base.block_entities) {
		const k = `${e.dim}|${e.type}`;
		beMap.set(k, { label: `${shortId(e.type)} (${shortId(e.dim)})`, b: e.total_ns / 1e6 / bt, h: 0 });
	}
	for (const e of head.block_entities) {
		const k = `${e.dim}|${e.type}`;
		const cur = beMap.get(k) ?? { label: `${shortId(e.type)} (${shortId(e.dim)})`, b: 0, h: 0 };
		cur.h = e.total_ns / 1e6 / ht;
		beMap.set(k, cur);
	}

	return {
		msptMeanDelta: head.summary.mspt_mean - base.summary.mspt_mean,
		msptP95Delta: head.summary.mspt_p95 - base.summary.mspt_p95,
		msptP99Delta: head.summary.mspt_p99 - base.summary.mspt_p99,
		msptMaxDelta: head.summary.mspt_max - base.summary.mspt_max,
		tpsDelta: head.summary.tps_avg - base.summary.tps_avg,
		rssDelta: head.server.rss_bytes - base.server.rss_bytes,
		phases: toRows(phaseMap),
		entities: toRows(entMap).slice(0, 30),
		blockEntities: toRows(beMap).slice(0, 30),
	};
}

/** Browser-side file loader supporting both `.calcite-profile.json` and `/perf` `.zip` archives. */
export async function parseUploadedFile(file: File): Promise<CalciteProfile> {
	const buf = await file.arrayBuffer();
	const bytes = new Uint8Array(buf);
	// ZIP magic `PK\x03\x04`
	if (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
		const extracted = await extractJsonFromPerfZip(bytes);
		if (!extracted) {
			throw new Error('ZIP archive does not contain server/profile.json or server/ticks.csv.');
		}
		return extracted;
	}
	const text = new TextDecoder().decode(bytes);
	let parsed: unknown;
	try {
		parsed = JSON.parse(text);
	} catch {
		throw new Error('File is not valid JSON.');
	}
	const valid = validateProfile(parsed);
	if (!valid) {
		throw new Error('JSON file is not a valid calcite-profile v1 report.');
	}
	return valid;
}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
	const ds = new DecompressionStream('deflate-raw');
	const writer = ds.writable.getWriter();
	const copy = new Uint8Array(data.byteLength);
	copy.set(data);
	await writer.write(copy);
	await writer.close();
	const res = await new Response(ds.readable).arrayBuffer();
	return new Uint8Array(res);
}

async function extractJsonFromPerfZip(bytes: Uint8Array): Promise<CalciteProfile | null> {
	const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	// Locate End of Central Directory (EOCD) signature 0x06054b50 from the tail.
	let eocd = -1;
	const minOff = Math.max(0, bytes.length - 65557);
	for (let i = bytes.length - 22; i >= minOff; i--) {
		if (dv.getUint32(i, true) === 0x06054b50) {
			eocd = i;
			break;
		}
	}
	if (eocd < 0) return null;
	const totalEntries = dv.getUint16(eocd + 10, true);
	const cdOffset = dv.getUint32(eocd + 16, true);
	const dec = new TextDecoder();
	let pos = cdOffset;
	let ticksCsv: string | null = null;
	let profileJson: string | null = null;

	for (let e = 0; e < totalEntries && pos + 46 <= bytes.length; e++) {
		if (dv.getUint32(pos, true) !== 0x02014b50) break;
		const method = dv.getUint16(pos + 10, true);
		const compSize = dv.getUint32(pos + 20, true);
		const nameLen = dv.getUint16(pos + 28, true);
		const extraLen = dv.getUint16(pos + 30, true);
		const commentLen = dv.getUint16(pos + 32, true);
		const localOff = dv.getUint32(pos + 42, true);
		const name = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
		pos += 46 + nameLen + extraLen + commentLen;

		if (name !== 'server/profile.json' && name !== 'server/ticks.csv') continue;
		if (localOff + 30 > bytes.length || dv.getUint32(localOff, true) !== 0x04034b50) continue;
		const lNameLen = dv.getUint16(localOff + 26, true);
		const lExtraLen = dv.getUint16(localOff + 28, true);
		const dataStart = localOff + 30 + lNameLen + lExtraLen;
		const slice = bytes.subarray(dataStart, dataStart + compSize);
		let rawBytes: Uint8Array;
		if (method === 0) rawBytes = slice;
		else if (method === 8) rawBytes = await inflateRaw(slice);
		else continue;

		if (name === 'server/profile.json') profileJson = dec.decode(rawBytes);
		if (name === 'server/ticks.csv') ticksCsv = dec.decode(rawBytes);
	}

	if (profileJson) {
		const valid = validateProfile(JSON.parse(profileJson));
		if (valid) return valid;
	}
	if (ticksCsv) {
		return profileFromTicksCsv(ticksCsv);
	}
	return null;
}

function profileFromTicksCsv(csv: string): CalciteProfile | null {
	const ticks: ProfileTick[] = [];
	const lines = csv.split(/\r?\n/);
	for (let i = 1; i < lines.length; i++) {
		const parts = lines[i].trim().split(',');
		if (parts.length < 2) continue;
		const t = Number.parseInt(parts[0], 10);
		const ns = Number.parseFloat(parts[1]);
		if (!Number.isFinite(t) || !Number.isFinite(ns)) continue;
		const p = new Array<number>(TICK_PHASE_IDS.length).fill(0);
		p[10] = ns;
		ticks.push({ t, ns, flags: ns >= 50e6 ? FLAG_SPIKE : 0, p });
	}
	if (ticks.length === 0) return null;
	const sorted = ticks.map((x) => x.ns).sort((a, b) => a - b);
	const total = sorted.reduce((a, b) => a + b, 0);
	const mean = total / sorted.length;
	const p50 = sorted[Math.floor(sorted.length / 2)];
	const p95 = sorted[Math.floor((sorted.length - 1) * 0.95)];
	const p99 = sorted[Math.floor((sorted.length - 1) * 0.99)];
	const max = sorted[sorted.length - 1];
	return {
		format: 'calcite-profile',
		version: 1,
		created_at: Date.now(),
		duration_ms: ticks.length * 50,
		tick_count: ticks.length,
		kept_ticks: ticks.length,
		first_tick: ticks[0].t,
		only_ticks_over_ms: 0,
		server: {
			brand: 'calcite',
			mc_version: 'unknown',
			calcite_commit: 'dev',
			calcite_tag: '',
			os: 'unknown',
			arch: 'unknown',
			cpus: 1,
			tick_rate: 20,
			view_distance: 10,
			sim_distance: 10,
			chunk_workers: 0,
			players: 0,
			max_players: 20,
			cpu_pct: 0,
			rss_bytes: 0,
			memory_limit_bytes: 0,
			uptime_ms: 0,
		},
		summary: {
			tps_avg: 20,
			tps_5s: 20,
			tps_1m: 20,
			tps_5m: 20,
			tps_15m: 20,
			mspt_mean: mean / 1e6,
			mspt_min: sorted[0] / 1e6,
			mspt_p50: p50 / 1e6,
			mspt_p95: p95 / 1e6,
			mspt_p99: p99 / 1e6,
			mspt_max: max / 1e6,
			spike_count: ticks.filter((x) => (x.flags & FLAG_SPIKE) !== 0).length,
			spike_threshold_ms: 50,
			total_work_ns: total,
		},
		phases: [{ id: 'other', label: 'Other', total_ns: total, max_ns: max, ticks: ticks.length }],
		tree: { name: 'tick', total_ns: total, self_ns: total, calls: ticks.length, max_ns: max, children: [] },
		entities: [],
		block_entities: [],
		functions: [],
		chunks: [],
		dimensions: [],
		worldgen: { strongholds_ns: 0, starts_ns: 0, biomes_ns: 0, terrain_ns: 0, features_ns: 0, finish_ns: 0 },
		ticks,
		spikes: ticks
			.filter((x) => (x.flags & FLAG_SPIKE) !== 0)
			.map((x) => ({ t: x.t, at_ms: Date.now(), ns: x.ns, flags: x.flags, dominant: 'other', p: x.p })),
	};
}

/** Deterministic realistic survival-server sample profile for testing the viewer without a server. */
export function makeSampleProfile(variant: 'base' | 'optimized' = 'base'): CalciteProfile {
	const factor = variant === 'optimized' ? 0.56 : 1.0;
	const tickCount = 300;
	const firstTick = 184200;
	const baseAt = Date.now() - 15000;
	const ticks: ProfileTick[] = [];
	const spikes: ProfileSpike[] = [];
	const phaseTotals = new Array<number>(TICK_PHASE_IDS.length).fill(0);
	const phaseMax = new Array<number>(TICK_PHASE_IDS.length).fill(0);
	let totalWork = 0;

	// Deterministic PRNG
	let seed = variant === 'optimized' ? 918273 : 123456;
	const rand = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 4294967296;
	};

	for (let i = 0; i < tickCount; i++) {
		const isAutosave = i === 180;
		const isVillagerSpike = i === 74 || i === 238;
		const isJournal = i % 5 === 0;
		const wave = 1 + 0.18 * Math.sin(i / 14);
		const p = new Array<number>(TICK_PHASE_IDS.length).fill(0);
		p[0] = Math.round((220_000 + rand() * 140_000) * factor); // between
		p[1] = Math.round((110_000 + rand() * 90_000) * factor); // scheduled
		p[2] = Math.round((620_000 + rand() * 180_000) * factor); // functions
		p[3] = Math.round((480_000 + rand() * 260_000) * factor); // block_ticks
		p[4] = Math.round((2_900_000 + rand() * 1_100_000) * wave * factor); // chunks
		p[5] = Math.round((180_000 + rand() * 120_000) * factor); // block_events
		p[6] = Math.round(((isVillagerSpike ? 52_000_000 : 6_800_000) + rand() * 2_200_000) * wave * factor); // entities
		p[7] = Math.round((3_100_000 + rand() * 950_000) * factor); // block_entities
		p[8] = Math.round((1_250_000 + rand() * 450_000) * factor); // network
		p[9] = isAutosave ? Math.round(18_400_000 * factor) : isJournal ? Math.round(420_000 * factor) : 0; // persistence
		p[10] = Math.round(280_000 + rand() * 140_000); // other

		const ns = p.reduce((a, b) => a + b, 0);
		totalWork += ns;
		let flags = 0;
		if (isAutosave) flags |= FLAG_AUTOSAVE;
		if (isJournal) flags |= FLAG_JOURNAL;
		if (ns >= 50_000_000) flags |= FLAG_SPIKE;

		for (let j = 0; j < p.length; j++) {
			phaseTotals[j] += p[j];
			if (p[j] > phaseMax[j]) phaseMax[j] = p[j];
		}

		ticks.push({ t: firstTick + i, ns, flags, p });
		if (ns >= 50_000_000 || isAutosave) {
			let domIdx = 0;
			for (let j = 1; j < p.length; j++) if (p[j] > p[domIdx]) domIdx = j;
			spikes.push({
				t: firstTick + i,
				at_ms: baseAt + i * 50,
				ns,
				flags: flags | (ns >= 50_000_000 ? FLAG_SPIKE : 0),
				dominant: TICK_PHASE_IDS[domIdx],
				p,
			});
		}
	}

	const sortedNs = ticks.map((x) => x.ns).sort((a, b) => a - b);
	const entTotal = phaseTotals[6];
	const beTotal = phaseTotals[7];
	const chkTotal = phaseTotals[4];

	const entities: ProfileEntityRow[] = [
		{ type: 'minecraft:villager', dim: 'minecraft:overworld', total_ns: Math.round(entTotal * 0.48), calls: 318 * tickCount, max_ns: Math.round(3_800_000 * factor), count: 318 },
		{ type: 'minecraft:zombie', dim: 'minecraft:overworld', total_ns: Math.round(entTotal * 0.14), calls: 74 * tickCount, max_ns: Math.round(920_000 * factor), count: 74 },
		{ type: 'minecraft:item', dim: 'minecraft:overworld', total_ns: Math.round(entTotal * 0.12), calls: 412 * tickCount, max_ns: Math.round(410_000 * factor), count: 412 },
		{ type: 'minecraft:piglin', dim: 'minecraft:the_nether', total_ns: Math.round(entTotal * 0.1), calls: 62 * tickCount, max_ns: Math.round(1_150_000 * factor), count: 62 },
		{ type: 'minecraft:iron_golem', dim: 'minecraft:overworld', total_ns: Math.round(entTotal * 0.06), calls: 24 * tickCount, max_ns: Math.round(740_000 * factor), count: 24 },
		{ type: 'minecraft:skeleton', dim: 'minecraft:overworld', total_ns: Math.round(entTotal * 0.05), calls: 41 * tickCount, max_ns: Math.round(520_000 * factor), count: 41 },
		{ type: 'minecraft:hopper_minecart', dim: 'minecraft:overworld', total_ns: Math.round(entTotal * 0.03), calls: 38 * tickCount, max_ns: Math.round(480_000 * factor), count: 38 },
		{ type: 'minecraft:cow', dim: 'minecraft:overworld', total_ns: Math.round(entTotal * 0.02), calls: 96 * tickCount, max_ns: Math.round(190_000 * factor), count: 96 },
	];

	const blockEntities: ProfileEntityRow[] = [
		{ type: 'minecraft:hopper', dim: 'minecraft:overworld', total_ns: Math.round(beTotal * 0.54), calls: 640 * tickCount, max_ns: Math.round(620_000 * factor), count: 640 },
		{ type: 'minecraft:furnace', dim: 'minecraft:overworld', total_ns: Math.round(beTotal * 0.19), calls: 128 * tickCount, max_ns: Math.round(280_000 * factor), count: 128 },
		{ type: 'minecraft:mob_spawner', dim: 'minecraft:overworld', total_ns: Math.round(beTotal * 0.11), calls: 14 * tickCount, max_ns: Math.round(450_000 * factor), count: 14 },
		{ type: 'minecraft:beehive', dim: 'minecraft:overworld', total_ns: Math.round(beTotal * 0.07), calls: 52 * tickCount, max_ns: Math.round(210_000 * factor), count: 52 },
		{ type: 'minecraft:hopper', dim: 'minecraft:the_nether', total_ns: Math.round(beTotal * 0.06), calls: 94 * tickCount, max_ns: Math.round(310_000 * factor), count: 94 },
		{ type: 'minecraft:brewing_stand', dim: 'minecraft:overworld', total_ns: Math.round(beTotal * 0.03), calls: 26 * tickCount, max_ns: Math.round(110_000 * factor), count: 26 },
	];

	const functions: ProfileFunctionRow[] = [
		{ id: 'smp:tick_hud', total_ns: Math.round(phaseTotals[2] * 0.58), calls: tickCount, max_ns: Math.round(690_000 * factor) },
		{ id: 'smp:region_guards', total_ns: Math.round(phaseTotals[2] * 0.29), calls: tickCount, max_ns: Math.round(410_000 * factor) },
		{ id: 'smp:afk_check', total_ns: Math.round(phaseTotals[2] * 0.13), calls: Math.floor(tickCount / 20), max_ns: Math.round(520_000 * factor) },
	];

	const chunks: ProfileChunkRow[] = [
		{ dim: 'minecraft:overworld', x: 12, z: -4, total_ns: Math.round(totalWork * 0.26), entities_ns: Math.round(entTotal * 0.34), be_ns: Math.round(beTotal * 0.42), chunk_ns: Math.round(chkTotal * 0.08), entities: 164, block_entities: 248 },
		{ dim: 'minecraft:overworld', x: 13, z: -4, total_ns: Math.round(totalWork * 0.12), entities_ns: Math.round(entTotal * 0.16), be_ns: Math.round(beTotal * 0.18), chunk_ns: Math.round(chkTotal * 0.05), entities: 86, block_entities: 112 },
		{ dim: 'minecraft:overworld', x: 12, z: -3, total_ns: Math.round(totalWork * 0.08), entities_ns: Math.round(entTotal * 0.09), be_ns: Math.round(beTotal * 0.14), chunk_ns: Math.round(chkTotal * 0.04), entities: 54, block_entities: 84 },
		{ dim: 'minecraft:overworld', x: 0, z: 0, total_ns: Math.round(totalWork * 0.07), entities_ns: Math.round(entTotal * 0.08), be_ns: Math.round(beTotal * 0.09), chunk_ns: Math.round(chkTotal * 0.06), entities: 48, block_entities: 62 },
		{ dim: 'minecraft:overworld', x: -3, z: 2, total_ns: Math.round(totalWork * 0.05), entities_ns: Math.round(entTotal * 0.06), be_ns: Math.round(beTotal * 0.05), chunk_ns: Math.round(chkTotal * 0.05), entities: 39, block_entities: 34 },
		{ dim: 'minecraft:overworld', x: 11, z: -4, total_ns: Math.round(totalWork * 0.04), entities_ns: Math.round(entTotal * 0.05), be_ns: Math.round(beTotal * 0.04), chunk_ns: Math.round(chkTotal * 0.04), entities: 28, block_entities: 26 },
		{ dim: 'minecraft:overworld', x: 1, z: -1, total_ns: Math.round(totalWork * 0.03), entities_ns: Math.round(entTotal * 0.03), be_ns: Math.round(beTotal * 0.03), chunk_ns: Math.round(chkTotal * 0.04), entities: 18, block_entities: 16 },
		{ dim: 'minecraft:overworld', x: -2, z: 1, total_ns: Math.round(totalWork * 0.025), entities_ns: Math.round(entTotal * 0.02), be_ns: Math.round(beTotal * 0.02), chunk_ns: Math.round(chkTotal * 0.04), entities: 14, block_entities: 10 },
		{ dim: 'minecraft:the_nether', x: 2, z: -1, total_ns: Math.round(totalWork * 0.06), entities_ns: Math.round(entTotal * 0.09), be_ns: Math.round(beTotal * 0.06), chunk_ns: Math.round(chkTotal * 0.04), entities: 62, block_entities: 94 },
		{ dim: 'minecraft:the_nether', x: 3, z: -1, total_ns: Math.round(totalWork * 0.02), entities_ns: Math.round(entTotal * 0.02), be_ns: Math.round(beTotal * 0.01), chunk_ns: Math.round(chkTotal * 0.02), entities: 16, block_entities: 12 },
	];

	const tree: ProfileTreeNode = {
		name: 'tick',
		total_ns: totalWork,
		self_ns: phaseTotals[10],
		calls: tickCount,
		max_ns: sortedNs[sortedNs.length - 1],
		children: [
			{
				name: 'level:minecraft:overworld',
				total_ns: Math.round((entTotal + beTotal + chkTotal + phaseTotals[3] + phaseTotals[5]) * 0.88),
				self_ns: 0,
				calls: tickCount,
				max_ns: Math.round(sortedNs[sortedNs.length - 1] * 0.82),
				children: [
					{
						name: 'entities',
						total_ns: Math.round(entTotal * 0.9),
						self_ns: Math.round(entTotal * 0.04),
						calls: tickCount,
						max_ns: phaseMax[6],
						children: entities
							.filter((e) => e.dim === 'minecraft:overworld')
							.map((e) => ({ name: e.type, total_ns: e.total_ns, self_ns: e.total_ns, calls: e.calls, max_ns: e.max_ns, children: [] })),
					},
					{
						name: 'block_entities',
						total_ns: Math.round(beTotal * 0.94),
						self_ns: Math.round(beTotal * 0.03),
						calls: tickCount,
						max_ns: phaseMax[7],
						children: blockEntities
							.filter((b) => b.dim === 'minecraft:overworld')
							.map((b) => ({ name: b.type, total_ns: b.total_ns, self_ns: b.total_ns, calls: b.calls, max_ns: b.max_ns, children: [] })),
					},
					{
						name: 'chunks',
						total_ns: Math.round(chkTotal * 0.84),
						self_ns: Math.round(chkTotal * 0.06),
						calls: tickCount,
						max_ns: phaseMax[4],
						children: [
							{ name: 'natural_spawning', total_ns: Math.round(chkTotal * 0.36), self_ns: Math.round(chkTotal * 0.36), calls: tickCount, max_ns: 0, children: [] },
							{ name: 'random_ticks', total_ns: Math.round(chkTotal * 0.27), self_ns: Math.round(chkTotal * 0.27), calls: tickCount, max_ns: 0, children: [] },
							{ name: 'broadcast_changes', total_ns: Math.round(chkTotal * 0.1), self_ns: Math.round(chkTotal * 0.1), calls: tickCount, max_ns: 0, children: [] },
							{ name: 'poi_tick', total_ns: Math.round(chkTotal * 0.05), self_ns: Math.round(chkTotal * 0.05), calls: tickCount, max_ns: 0, children: [] },
						],
					},
					{ name: 'block_ticks', total_ns: phaseTotals[3], self_ns: phaseTotals[3], calls: tickCount, max_ns: phaseMax[3], children: [] },
					{ name: 'block_events', total_ns: phaseTotals[5], self_ns: phaseTotals[5], calls: tickCount, max_ns: phaseMax[5], children: [] },
				],
			},
			{
				name: 'level:minecraft:the_nether',
				total_ns: Math.round((entTotal + beTotal + chkTotal) * 0.12),
				self_ns: 0,
				calls: tickCount,
				max_ns: Math.round(sortedNs[sortedNs.length - 1] * 0.12),
				children: [
					{
						name: 'entities',
						total_ns: Math.round(entTotal * 0.1),
						self_ns: 0,
						calls: tickCount,
						max_ns: Math.round(phaseMax[6] * 0.15),
						children: entities
							.filter((e) => e.dim === 'minecraft:the_nether')
							.map((e) => ({ name: e.type, total_ns: e.total_ns, self_ns: e.total_ns, calls: e.calls, max_ns: e.max_ns, children: [] })),
					},
					{
						name: 'block_entities',
						total_ns: Math.round(beTotal * 0.06),
						self_ns: 0,
						calls: tickCount,
						max_ns: Math.round(phaseMax[7] * 0.1),
						children: blockEntities
							.filter((b) => b.dim === 'minecraft:the_nether')
							.map((b) => ({ name: b.type, total_ns: b.total_ns, self_ns: b.total_ns, calls: b.calls, max_ns: b.max_ns, children: [] })),
					},
				],
			},
			{ name: 'network', total_ns: phaseTotals[8], self_ns: phaseTotals[8], calls: tickCount, max_ns: phaseMax[8], children: [] },
			{
				name: 'functions',
				total_ns: phaseTotals[2],
				self_ns: 0,
				calls: tickCount,
				max_ns: phaseMax[2],
				children: functions.map((f) => ({ name: f.id, total_ns: f.total_ns, self_ns: f.total_ns, calls: f.calls, max_ns: f.max_ns, children: [] })),
			},
			{ name: 'persistence', total_ns: phaseTotals[9], self_ns: phaseTotals[9], calls: 61, max_ns: phaseMax[9], children: [] },
			{ name: 'between', total_ns: phaseTotals[0], self_ns: phaseTotals[0], calls: tickCount, max_ns: phaseMax[0], children: [] },
			{ name: 'scheduled', total_ns: phaseTotals[1], self_ns: phaseTotals[1], calls: tickCount, max_ns: phaseMax[1], children: [] },
		],
	};

	const phases: ProfilePhase[] = TICK_PHASE_IDS.map((id, i) => ({
		id,
		label: PHASE_META[id].label,
		total_ns: phaseTotals[i],
		max_ns: phaseMax[i],
		ticks: tickCount,
	}));

	return {
		format: 'calcite-profile',
		version: 1,
		created_at: baseAt,
		duration_ms: 15000,
		tick_count: tickCount,
		kept_ticks: tickCount,
		first_tick: firstTick,
		only_ticks_over_ms: 0,
		server: {
			brand: 'calcite',
			mc_version: '26.4',
			calcite_commit: variant === 'optimized' ? 'f91a2c4' : '8b22d65',
			calcite_tag: 'nightly-2026-12-10',
			os: 'linux',
			arch: 'x86_64',
			cpus: 16,
			tick_rate: 20,
			view_distance: 12,
			sim_distance: 10,
			chunk_workers: 15,
			players: 28,
			max_players: 100,
			cpu_pct: variant === 'optimized' ? 14.2 : 24.8,
			rss_bytes: variant === 'optimized' ? 312 * 1024 * 1024 : 386 * 1024 * 1024,
			memory_limit_bytes: 16 * 1024 * 1024 * 1024,
			uptime_ms: 14_820_000,
		},
		summary: {
			tps_avg: variant === 'optimized' ? 20.0 : 19.8,
			tps_5s: 20.0,
			tps_1m: variant === 'optimized' ? 20.0 : 19.8,
			tps_5m: variant === 'optimized' ? 20.0 : 19.9,
			tps_15m: 20.0,
			mspt_mean: totalWork / tickCount / 1e6,
			mspt_min: sortedNs[0] / 1e6,
			mspt_p50: sortedNs[Math.floor(sortedNs.length / 2)] / 1e6,
			mspt_p95: sortedNs[Math.floor((sortedNs.length - 1) * 0.95)] / 1e6,
			mspt_p99: sortedNs[Math.floor((sortedNs.length - 1) * 0.99)] / 1e6,
			mspt_max: sortedNs[sortedNs.length - 1] / 1e6,
			spike_count: spikes.filter((s) => (s.flags & FLAG_SPIKE) !== 0).length,
			spike_threshold_ms: 50,
			total_work_ns: totalWork,
		},
		phases,
		tree,
		entities,
		block_entities: blockEntities,
		functions,
		chunks,
		dimensions: [
			{ id: 'minecraft:overworld', loaded_chunks: 1842, ticking_chunks: 612, entities: 1120, block_entities: 860, pending_block_ticks: 42, pending_fluid_ticks: 9, chunks_away: 0 },
			{ id: 'minecraft:the_nether', loaded_chunks: 320, ticking_chunks: 118, entities: 94, block_entities: 106, pending_block_ticks: 6, pending_fluid_ticks: 2, chunks_away: 0 },
			{ id: 'minecraft:the_end', loaded_chunks: 49, ticking_chunks: 0, entities: 0, block_entities: 0, pending_block_ticks: 0, pending_fluid_ticks: 0, chunks_away: 0 },
		],
		worldgen: {
			strongholds_ns: 0,
			starts_ns: Math.round(48_000_000 * factor),
			biomes_ns: Math.round(135_000_000 * factor),
			terrain_ns: Math.round(1_240_000_000 * factor),
			features_ns: Math.round(520_000_000 * factor),
			finish_ns: Math.round(92_000_000 * factor),
		},
		ticks,
		spikes,
	};
}
