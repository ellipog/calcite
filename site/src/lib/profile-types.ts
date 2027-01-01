// Schema, validation, diagnostics, diffing, ZIP/JSON loading, and sample data for `calcite-profile` v1.

import { profileNoun, profileText, profileNumbers, unitsOf } from './i18n/profile';
import { samplesText } from './i18n/profile-samples';
import { stepText } from './i18n/profile-steps';
import type { Locale } from './i18n/config';
import { t as tpl } from './i18n/client-en';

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

/** What the server was built from. Its commit and branch are empty where the build doesn't say. */
export interface ProfileBuild {
	mode: string;
	commit: string;
	branch: string;
	changed: boolean;
	built_at: number;
	calx_version: string;
	calx_commit: string;
}

export interface ProfilePool {
	id: string;
	threads: number;
	per_dimension: boolean;
}

/** Settings or game rules by name. */
export type ProfileSettings = Record<string, number | boolean | string>;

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
	/** What it ran with, from revision 3 on. */
	build?: ProfileBuild;
	cpu_model?: string;
	container?: boolean;
	pools?: ProfilePool[];
	settings?: ProfileSettings;
	game_rules?: ProfileSettings;
	packs?: string[];
	other_packs?: number;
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
	plugin_ns?: number;
	plugin_share?: number;
	plugin_between_ns?: number;
	xray_ns?: number;
	xray_share?: number;
	xray_off_tick_ns?: number;
}

export interface ProfilePhase {
	id: string;
	label: string;
	total_ns: number;
	max_ns: number;
	ticks: number;
}

/** A part of a phase that is timed while a profile runs. */
export interface ProfileStep {
	id: string;
	phase: string;
	total_ns: number;
	max_ns: number;
	ticks: number;
}

/** What the kernel gave the tick thread in one tick, on Linux. */
export interface ProfileTickCpu {
	run_ns?: number;
	wait_ns?: number;
	throttled_us?: number;
	/** The most the host of a virtual server can have taken, read for a slow tick that mostly neither ran nor waited. */
	stolen_us?: number;
}

/** The process's CPU time, its tick thread's, its CPU quota (0 when it has none) and what the machine's host took, on Linux. */
export interface ProfileCpu {
	process_ns: number;
	ticks?: number;
	tick_run_ns?: number;
	tick_wait_ns?: number;
	quota_cpus?: number;
	quota_period_us?: number;
	periods?: number;
	throttled_periods?: number;
	throttled_us?: number;
	/** The processors the server could run on, or the machine's, which the throttled time is added up over. */
	processors?: number;
	stolen_us?: number;
}

/** What a pool of threads did while the profile ran: its threads' times, on Linux, and how much work it had at the end of a tick. */
export interface ProfilePoolUse {
	id: string;
	/** The most at once, in all dimensions. */
	threads?: number;
	run_ns?: number;
	wait_ns?: number;
	idle_ns?: number;
	queue_mean?: number;
	queue_max?: number;
}

/** Something the tick thread waited for, in the ticks and between them. */
export interface ProfileWait {
	id: string;
	total_ns: number;
	/** The most in one tick, or between two. */
	max_ns: number;
	times: number;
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
	/** What 95 of 100 of its ticks took at most, from revision 5 on. */
	p95_ns?: number;
	count: number;
}

export interface ProfileFunctionRow {
	id: string;
	total_ns: number;
	calls: number;
	max_ns: number;
	p95_ns?: number;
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

export interface ProfileTick extends ProfileTickCpu {
	t: number;
	ns: number;
	flags: number;
	p: number[];
	plugin_ns?: number;
}

export interface ProfileSpike extends ProfileTickCpu {
	t: number;
	at_ms: number;
	ns: number;
	flags: number;
	dominant: string;
	p: number[];
	plugin_ns?: number;
	plugin?: string;
	plugin_top_ns?: number;
	handler?: string;
	handler_ns?: number;
	xray_ns?: number;
	xray_part?: string;
	xray_part_ns?: number;
	steps?: { id: string; ns: number }[];
	waits?: { id: string; ns: number }[];
	/** What it did with chunks and what was left, in `chunk_work`'s order. */
	c?: number[];
}

const SAMPLE_KEYS = ['at_ms', 'chunks', 'ticking', 'entities', 'block_entities', 'players', 'memory_bytes', 'read_bytes', 'written_bytes', 'syncs', 'sync_ns', 'sync_max_ns', 'page_faults', 'disk_faults', 'waits', 'forced_off'] as const;

/** How things were at one time: the counts then, and what the process had done since the first sample. */
export type ProfileSample = Partial<Record<(typeof SAMPLE_KEYS)[number], number>> & { held_by: Record<string, number> };

/** A cost, `memory` or a phase, that grew faster than the count `per` from the first third of the samples to the last. */
export interface ProfileGrowth {
	cost: string;
	per: string;
	cost_before: number;
	cost_after: number;
	size_before: number;
	size_after: number;
}

/** Packets of one kind. `bytes` is before compression, `wire_bytes` as they went. */
export interface ProfilePacketKind {
	id: string;
	count?: number;
	bytes?: number;
	wire_bytes?: number;
}

/** What one player's connection had, or those that are no player's. Players are only numbers. */
export interface ProfilePacketPlayer {
	player?: number;
	sent?: number;
	sent_bytes?: number;
	wire_bytes?: number;
	read?: number;
	read_bytes?: number;
	most: ProfilePacketKind[];
}

export interface ProfilePackets {
	encode_ns?: number;
	compress_ns?: number;
	flush_ns?: number;
	/** Of the first two, the tick thread's. */
	tick_encode_ns?: number;
	players_met?: number;
	sent: ProfilePacketKind[];
	read: ProfilePacketKind[];
	players: ProfilePacketPlayer[];
	others: ProfilePacketPlayer;
}

/** What was done with chunks has `total` and `ticks`; what was left as a tick ended has `mean`. */
export interface ProfileChunkWork {
	id: string;
	total?: number;
	ticks?: number;
	mean?: number;
	max?: number;
}

/** Where an anti-xray part runs: only `tick` holds up a tick. */
export type XrayWhere = 'tick' | 'ray_threads' | 'chunk_writers';

export interface ProfileXrayPart {
	id: string;
	label: string;
	where: XrayWhere;
	total_ns: number;
	ms_per_tick: number;
	ticks: number;
	max_ns: number;
}

/** The profile's `hide_ores` section: totals, counts and memory, never a player. */
export interface ProfileXray {
	on: boolean;
	mode: string;
	layers: string;
	ticks: number;
	tick_ns: number;
	tick_ms_per_tick: number;
	tick_share: number;
	tick_max_ns: number;
	ray_threads_ns: number;
	ray_threads_ms_per_tick: number;
	chunk_writers_ns: number;
	chunk_writers_ms_per_tick: number;
	parts: ProfileXrayPart[];
	counts: Record<string, number>;
	memory: Record<string, number>;
}

interface ProfilePluginStats {
	calls: number;
	self_ns: number;
	max_ns: number;
	budget_hits: number;
	faults: number;
}

export interface ProfilePluginHandler extends ProfilePluginStats {
	handler: string;
}

export interface ProfilePlugin extends ProfilePluginStats {
	id: string;
	version: string;
	runtime: string;
	enabled: boolean;
	ms_per_tick: number;
	heap_bytes: number;
	worker_calls: number;
	worker_ns: number;
	worker_budget_hits: number;
	worker_faults: number;
	handlers: ProfilePluginHandler[];
}

export interface CalciteProfile {
	format: 'calcite-profile';
	version: 1;
	revision?: number;
	created_at: number;
	duration_ms: number;
	tick_count: number;
	kept_ticks: number;
	first_tick: number;
	only_ticks_over_ms: number;
	server: ProfileServer;
	summary: ProfileSummary;
	phases: ProfilePhase[];
	steps?: ProfileStep[];
	cpu?: ProfileCpu;
	/** From revision 4 on. */
	pools?: ProfilePoolUse[];
	/** The chunks asked for and not ready at the end of a tick, in all dimensions. */
	chunks_away?: { mean: number; max: number };
	chunk_work?: ProfileChunkWork[];
	samples?: ProfileSample[];
	growth?: ProfileGrowth[];
	packets?: ProfilePackets;
	waits?: ProfileWait[];
	tree: ProfileTreeNode;
	entities: ProfileEntityRow[];
	block_entities: ProfileEntityRow[];
	functions: ProfileFunctionRow[];
	chunks: ProfileChunkRow[];
	dimensions: ProfileDimRow[];
	worldgen: ProfileWorldgen;
	ticks: ProfileTick[];
	spikes: ProfileSpike[];
	plugins?: ProfilePlugin[];
	hide_ores?: ProfileXray;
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

function packetKinds(raw: unknown): ProfilePacketKind[] {
	if (!Array.isArray(raw)) return [];
	return raw.slice(0, 512).filter(isObj).map((k) => ({ id: str(k.id, 'unknown', 64), ...optionalNumbers(k, ['count', 'bytes', 'wire_bytes']) }));
}

function packetPlayer(raw: unknown): ProfilePacketPlayer {
	const p = isObj(raw) ? raw : {};
	return { ...optionalNumbers(p, ['player', 'sent', 'sent_bytes', 'wire_bytes', 'read', 'read_bytes']), most: packetKinds(p.most) };
}

function packetsOf(raw: Record<string, unknown>): ProfilePackets {
	return {
		...optionalNumbers(raw, ['encode_ns', 'compress_ns', 'flush_ns', 'tick_encode_ns', 'players_met']),
		sent: packetKinds(raw.sent),
		read: packetKinds(raw.read),
		players: Array.isArray(raw.players) ? raw.players.slice(0, 100).filter(isObj).map(packetPlayer) : [],
		others: packetPlayer(raw.others),
	};
}

function optionalNumbers<K extends string>(raw: Partial<Record<K, unknown>>, keys: readonly K[]): Partial<Record<K, number>> {
	const out: Partial<Record<K, number>> = {};
	for (const key of keys) {
		const value = raw[key];
		if (typeof value === 'number' && Number.isFinite(value)) out[key] = Math.max(0, value);
	}
	return out;
}

// Settings' names and values kept to numbers, switches and single short words, at most 128 of them, so
// a made-up file can't put text of its own on the page.
function sanitizeSettings(raw: Record<string, unknown>): ProfileSettings {
	const out: ProfileSettings = {};
	for (const [key, value] of Object.entries(raw).slice(0, 128)) {
		if (!/^[a-z][a-z_-]{0,63}$/.test(key)) continue;
		if (typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)) || (typeof value === 'string' && /^[a-z0-9_]{1,32}$/.test(value))) out[key] = value;
	}
	return out;
}

// What the server ran with, each part only where the file has it.
function sanitizeRun(srv: Record<string, unknown>): Partial<ProfileServer> {
	const { build, pools, settings, game_rules: rules, packs } = srv;
	return {
		...(isObj(build) && {
			build: {
				mode: str(build.mode, '', 16),
				commit: str(build.commit, '', 64),
				branch: str(build.branch, '', 128),
				changed: build.changed === true,
				built_at: Math.max(0, Math.floor(num(build.built_at))),
				calx_version: str(build.calx_version, '', 64),
				calx_commit: str(build.calx_commit, '', 64),
			},
		}),
		...(typeof srv.cpu_model === 'string' && { cpu_model: str(srv.cpu_model, '', 96) }),
		...(typeof srv.container === 'boolean' && { container: srv.container }),
		...(Array.isArray(pools) && {
			pools: pools.slice(0, 32).filter(isObj).map((p) => ({ id: str(p.id, 'other', 48), threads: Math.max(0, Math.floor(num(p.threads))), per_dimension: p.per_dimension === true })),
		}),
		...(isObj(settings) && { settings: sanitizeSettings(settings) }),
		...(isObj(rules) && { game_rules: sanitizeSettings(rules) }),
		...(Array.isArray(packs) && { packs: packs.slice(0, 16).filter((p): p is string => typeof p === 'string' && /^[a-z_]{1,48}$/.test(p)) }),
		...optionalNumbers(srv, ['other_packs']),
	};
}

const TICK_CPU = ['run_ns', 'wait_ns', 'throttled_us', 'stolen_us'] as const;
const CPU = ['ticks', 'tick_run_ns', 'tick_wait_ns', 'quota_cpus', 'quota_period_us', 'periods', 'throttled_periods', 'throttled_us', 'processors', 'stolen_us'] as const;

// A slow tick's steps or waits.
function namedTimes(raw: unknown[]): { id: string; ns: number }[] {
	return raw.slice(0, 16).filter(isObj).map((s) => ({ id: str(s.id, 'other', 48), ns: Math.max(0, num(s.ns)) }));
}

function pluginStats(raw: Record<string, unknown>): ProfilePluginStats {
	return {
		calls: Math.max(0, Math.floor(num(raw.calls))),
		self_ns: Math.max(0, num(raw.self_ns)),
		max_ns: Math.max(0, num(raw.max_ns)),
		budget_hits: Math.max(0, Math.floor(num(raw.budget_hits))),
		faults: Math.max(0, Math.floor(num(raw.faults))),
	};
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

	const steps: ProfileStep[] | undefined = Array.isArray(raw.steps)
		? raw.steps.slice(0, 128).filter(isObj).map((s) => ({
			id: str(s.id, 'other', 48),
			phase: str(s.phase, 'other', 48),
			total_ns: Math.max(0, num(s.total_ns)),
			max_ns: Math.max(0, num(s.max_ns)),
			ticks: Math.max(0, Math.floor(num(s.ticks))),
		}))
		: undefined;

	const mapEntities = (list: unknown): ProfileEntityRow[] =>
		(Array.isArray(list) ? list.slice(0, 300) : []).filter(isObj).map((e) => ({
			type: str(e.type, 'unknown', 128),
			dim: str(e.dim, 'minecraft:overworld', 128),
			total_ns: Math.max(0, num(e.total_ns)),
			calls: Math.max(0, Math.floor(num(e.calls))),
			max_ns: Math.max(0, num(e.max_ns)),
			...optionalNumbers(e, ['p95_ns']),
			count: Math.max(0, Math.floor(num(e.count))),
		}));

	const functions: ProfileFunctionRow[] = (Array.isArray(raw.functions) ? raw.functions.slice(0, 300) : [])
		.filter(isObj)
		.map((f) => ({
			id: str(f.id, 'unknown', 160),
			total_ns: Math.max(0, num(f.total_ns)),
			calls: Math.max(0, Math.floor(num(f.calls))),
			max_ns: Math.max(0, num(f.max_ns)),
			...optionalNumbers(f, ['p95_ns']),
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
			...optionalNumbers(t, ['plugin_ns', ...TICK_CPU]),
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
			...optionalNumbers(sp, ['plugin_ns', 'plugin_top_ns', 'handler_ns', 'xray_ns', 'xray_part_ns', ...TICK_CPU]),
			...(typeof sp.plugin === 'string' && { plugin: str(sp.plugin, '', 128) }),
			...(typeof sp.handler === 'string' && { handler: str(sp.handler, '', 128) }),
			...(typeof sp.xray_part === 'string' && { xray_part: str(sp.xray_part, '', 48) }),
			...(Array.isArray(sp.steps) && { steps: namedTimes(sp.steps) }),
			...(Array.isArray(sp.waits) && { waits: namedTimes(sp.waits) }),
			...(Array.isArray(sp.c) && { c: sp.c.slice(0, 32).map((n) => Math.max(0, num(n))) }),
		}));

	const plugins: ProfilePlugin[] | undefined = Array.isArray(raw.plugins)
		? raw.plugins.slice(0, 300).filter(isObj).map((p) => ({
			...pluginStats(p),
			id: str(p.id, 'unknown', 128),
			version: str(p.version, '', 64),
			runtime: str(p.runtime, '', 32),
			enabled: p.enabled === true,
			ms_per_tick: Math.max(0, num(p.ms_per_tick)),
			heap_bytes: Math.max(0, num(p.heap_bytes)),
			worker_calls: Math.max(0, Math.floor(num(p.worker_calls))),
			worker_ns: Math.max(0, num(p.worker_ns)),
			worker_budget_hits: Math.max(0, Math.floor(num(p.worker_budget_hits))),
			worker_faults: Math.max(0, Math.floor(num(p.worker_faults))),
			handlers: (Array.isArray(p.handlers) ? p.handlers.slice(0, 128) : []).filter(isObj).map((h) => ({
				...pluginStats(h),
				handler: str(h.handler, 'unknown', 128),
			})),
		}))
		: undefined;
	const pluginSummary = optionalNumbers(sum, ['plugin_ns', 'plugin_share', 'plugin_between_ns']);
	if (pluginSummary.plugin_share !== undefined) pluginSummary.plugin_share = Math.min(100, pluginSummary.plugin_share);
	const xraySummary = optionalNumbers(sum, ['xray_ns', 'xray_share', 'xray_off_tick_ns']);
	if (xraySummary.xray_share !== undefined) xraySummary.xray_share = Math.min(100, xraySummary.xray_share);
	const antiXray = isObj(raw.hide_ores) ? sanitizeXray(raw.hide_ores) : undefined;

	return {
		format: 'calcite-profile',
		version: 1,
		...optionalNumbers(raw, ['revision']),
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
			...sanitizeRun(srv),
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
			...pluginSummary,
			...xraySummary,
		},
		phases,
		...(steps && { steps }),
		...(isObj(raw.cpu) && { cpu: { process_ns: Math.max(0, num(raw.cpu.process_ns)), ...optionalNumbers(raw.cpu, CPU) } }),
		...(Array.isArray(raw.pools) && {
			pools: raw.pools.slice(0, 32).filter(isObj).map((p) => ({ id: str(p.id, 'other', 48), ...optionalNumbers(p, ['threads', 'run_ns', 'wait_ns', 'idle_ns', 'queue_mean', 'queue_max']) })),
		}),
		...(isObj(raw.chunks_away) && { chunks_away: { mean: Math.max(0, num(raw.chunks_away.mean)), max: Math.max(0, num(raw.chunks_away.max)) } }),
		...(Array.isArray(raw.samples) && {
			samples: raw.samples.slice(0, 1000).filter(isObj).map((s) => ({ ...optionalNumbers(s, SAMPLE_KEYS), held_by: isObj(s.held_by) ? optionalNumbers(s.held_by, ['chunks', 'plugins', 'anti_xray', 'files']) as Record<string, number> : {} })),
		}),
		...(Array.isArray(raw.growth) && {
			growth: raw.growth.slice(0, 32).filter(isObj).map((g) => ({
				cost: str(g.cost, 'other', 48),
				per: str(g.per, 'other', 48),
				cost_before: Math.max(0, num(g.cost_before)),
				cost_after: Math.max(0, num(g.cost_after)),
				size_before: Math.max(0, num(g.size_before)),
				size_after: Math.max(0, num(g.size_after)),
			})),
		}),
		...(isObj(raw.packets) && { packets: packetsOf(raw.packets) }),
		...(Array.isArray(raw.chunk_work) && {
			chunk_work: raw.chunk_work.slice(0, 32).filter(isObj).map((c) => ({ id: str(c.id, 'other', 48), ...optionalNumbers(c, ['total', 'ticks', 'mean', 'max']) })),
		}),
		...(Array.isArray(raw.waits) && {
			waits: raw.waits.slice(0, 32).filter(isObj).map((w) => ({ id: str(w.id, 'other', 48), total_ns: Math.max(0, num(w.total_ns)), max_ns: Math.max(0, num(w.max_ns)), times: Math.max(0, Math.floor(num(w.times))) })),
		}),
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
		...(plugins && { plugins }),
		...(antiXray && { hide_ores: antiXray }),
	};
}

const XRAY_WHERE: readonly XrayWhere[] = ['tick', 'ray_threads', 'chunk_writers'];

// Its numbers' names kept to short words, at most 64 of them, so a made-up file can't grow it.
function xrayNumbers(raw: unknown): Record<string, number> {
	const out: Record<string, number> = {};
	if (!isObj(raw)) return out;
	for (const [key, value] of Object.entries(raw).slice(0, 64)) {
		if (/^[a-z_]{1,48}$/.test(key) && typeof value === 'number' && Number.isFinite(value)) out[key] = Math.max(0, value);
	}
	return out;
}

function sanitizeXray(raw: Record<string, unknown>): ProfileXray {
	return {
		on: raw.on === true,
		mode: str(raw.mode, 'off', 16),
		layers: str(raw.layers, '', 200),
		ticks: Math.max(0, Math.floor(num(raw.ticks))),
		tick_ns: Math.max(0, num(raw.tick_ns)),
		tick_ms_per_tick: Math.max(0, num(raw.tick_ms_per_tick)),
		tick_share: Math.max(0, Math.min(100, num(raw.tick_share))),
		tick_max_ns: Math.max(0, num(raw.tick_max_ns)),
		ray_threads_ns: Math.max(0, num(raw.ray_threads_ns)),
		ray_threads_ms_per_tick: Math.max(0, num(raw.ray_threads_ms_per_tick)),
		chunk_writers_ns: Math.max(0, num(raw.chunk_writers_ns)),
		chunk_writers_ms_per_tick: Math.max(0, num(raw.chunk_writers_ms_per_tick)),
		parts: (Array.isArray(raw.parts) ? raw.parts.slice(0, 32) : []).filter(isObj).map((p) => ({
			id: str(p.id, 'other', 48),
			label: str(p.label, '', 128),
			where: XRAY_WHERE.includes(p.where as XrayWhere) ? p.where as XrayWhere : 'tick',
			total_ns: Math.max(0, num(p.total_ns)),
			ms_per_tick: Math.max(0, num(p.ms_per_tick)),
			ticks: Math.max(0, Math.floor(num(p.ticks))),
			max_ns: Math.max(0, num(p.max_ns)),
		})),
		counts: xrayNumbers(raw.counts),
		memory: xrayNumbers(raw.memory),
	};
}

export function shortId(id: string): string {
	return id.startsWith('minecraft:') ? id.slice('minecraft:'.length) : id;
}

export function fmtMs(ns: number, locale: Locale = 'en'): string {
	const { fixed } = profileNumbers(locale);
	const { milli, micro } = unitsOf(locale);
	const ms = ns / 1e6;
	if (ms >= 100) return `${fixed(ms, 1)} ${milli}`;
	if (ms >= 1) return `${fixed(ms, 2)} ${milli}`;
	if (ms >= 0.01) return `${fixed(ms, 3)} ${milli}`;
	return `${fixed(ns / 1e3, 1)} ${micro}`;
}

export function fmtRam(bytes: number, locale: Locale = 'en'): string {
	const { megabyte, gigabyte } = unitsOf(locale);
	if (!bytes) return `0 ${megabyte}`;
	const mib = bytes / (1024 * 1024);
	if (mib < 1024) return `${Math.round(mib)} ${megabyte}`;
	return `${profileNumbers(locale).fixed(bytes / (1024 * 1024 * 1024), 2)} ${gigabyte}`;
}

export function fmtDuration(ms: number, locale: Locale = 'en'): string {
	const s = Math.floor(ms / 1000);
	const { day, hour, minute, second, gap } = unitsOf(locale);
	if (s < 60) return `${s}${second}`;
	if (s < 3600) return `${Math.floor(s / 60)}${minute}${gap}${s % 60}${second}`;
	if (s < 86400) return `${Math.floor(s / 3600)}${hour}${gap}${Math.floor((s % 3600) / 60)}${minute}`;
	return `${Math.floor(s / 86400)}${day}${gap}${Math.floor((s % 86400) / 3600)}${hour}`;
}

/** What held a tick up, as its own CPU readings say. */
export type TickCause = 'throttled' | 'short' | 'waiting';

/** What took most of a tick, or null where its readings are missing or don't settle it. `processors` is the machine's. */
export function tickCause(t: { ns: number } & ProfileTickCpu, processors?: number): TickCause | null {
	// The thread that ticks always runs for some of it, so without that its times weren't counted.
	if (!t.run_ns || t.wait_ns === undefined) return null;
	if (t.wait_ns * 2 > t.ns) {
		// The time a quota took is added up over the processors, and the wait is one thread's.
		const held = processors ? ((t.throttled_us ?? 0) * 1000) / processors : 0;
		return held * 2 >= t.wait_ns ? 'throttled' : 'short';
	}
	// The host of a virtual server can have taken some of the rest, which isn't waiting.
	if (t.stolen_us === undefined) return null;
	return (t.ns - t.run_ns - t.wait_ns - t.stolen_us * 1000) * 2 > t.ns ? 'waiting' : null;
}

export interface DiagnosticFinding {
	severity: 'high' | 'medium' | 'info';
	title: string;
	detail: string;
	actionCmd?: string;
}

/** Extracts factual bottleneck findings directly from measured profile numbers. */
export function analyzeProfile(p: CalciteProfile, locale: Locale = 'en', phases: Record<PhaseId, { label: string }> = PHASE_META): DiagnosticFinding[] {
	const ui = profileText(locale);
	const { fixed } = profileNumbers(locale);
	const { milli } = unitsOf(locale);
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
				title: tpl(ui.phaseShare, { phase: phases[top.id as PhaseId]?.label ?? top.label, pct: fixed(share) }),
				detail: tpl(ui.phaseTime, { avg: fixed(perTickMs, 2), max: fixed(top.max_ns / 1e6, 2) }),
			});
		}
	}

	// What grew faster than the world did
	const over = samplesText(locale);
	for (const g of p.growth ?? []) {
		const memory = g.cost === 'memory';
		const show = (v: number) => (memory ? fmtRam(v, locale) : `${fixed(v / 1e6, 2)} ${milli}`);
		findings.push({
			severity: 'medium',
			title: tpl(over.grew, { cost: memory ? over.memory : (phases[g.cost as PhaseId]?.label ?? g.cost) }),
			detail: tpl(over.grewDetail, {
				before: show(g.cost_before),
				after: show(g.cost_after),
				per: Object.hasOwn(over, g.per) ? over[g.per as keyof typeof over] : g.per,
				from: fixed(g.size_before, 1),
				to: fixed(g.size_after, 1),
			}),
		});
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
				title: tpl(ui.entityTime, { type: shortId(top.type), avg: fixed(perTickMs, 2) }),
				detail: tpl(ui.entityShare, { pct: fixed(share, 1), count: fixed(top.count || Math.round(top.calls / ticks)), dim: shortId(top.dim), us: fixed(usPerCall, 1) }),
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
				title: tpl(ui.entityTime, { type: shortId(top.type), avg: fixed(perTickMs, 2) }),
				detail: tpl(ui.blockShare, { pct: fixed(share, 1), count: fixed(top.count), dim: shortId(top.dim) }),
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
				title: tpl(ui.hot, { x: hot.x, z: hot.z, dim: shortId(hot.dim) }),
				detail: tpl(ui.hotDetail, { pct: fixed(chunkShare, 1), avg: fixed(perTickMs, 2), entities: fixed(hot.entities), blocks: fixed(hot.block_entities) }),
				actionCmd: `/execute in ${hot.dim} run tp @s ${bx} 100 ${bz}`,
			});
		}
	}

	// Spikes
	const overBudget = p.ticks.filter((t) => t.ns / 1e6 >= budgetMs);
	if (overBudget.length > 0) {
		const worst = overBudget.reduce((a, b) => (b.ns > a.ns ? b : a), overBudget[0]);
		const autosaves = overBudget.filter((t) => (t.flags & FLAG_AUTOSAVE) !== 0).length;
		const extra = autosaves > 0 ? tpl(ui.saved, { count: fixed(autosaves) }) : '';
		findings.push({
			severity: worst.ns / 1e6 >= budgetMs * 2 ? 'high' : 'medium',
			title: tpl(ui.exceeded, { count: fixed(overBudget.length), unit: profileNoun(locale, overBudget.length, 'tick', overBudget.length === 1 ? ui.tick : ui.ticks), ms: fixed(budgetMs) }),
			detail: tpl(ui.worst, { id: worst.t, ms: fixed(worst.ns / 1e6, 1), extra }),
		});

		// What held most of them up, where it wasn't the work.
		const steps = stepText(locale);
		for (const cause of ['throttled', 'short', 'waiting'] as const) {
			const held = overBudget.filter((t) => tickCause(t, p.cpu?.processors) === cause);
			if (held.length * 2 <= overBudget.length) continue;
			const quotaOut = cause !== 'waiting' && p.cpu?.throttled_periods ? ` ${tpl(steps.quotaOut, { count: fixed(p.cpu.throttled_periods), total: fixed(p.cpu.periods ?? 0) })}` : '';
			const time = (key: 'ns' | 'run_ns' | 'wait_ns') => `${fixed(held.reduce((a, t) => a + (t[key] ?? 0), 0) / 1e6)} ${milli}`;
			findings.unshift({
				severity: 'high',
				title: tpl(steps[`${cause}Ticks`], { count: fixed(held.length), total: fixed(overBudget.length) }),
				detail: tpl(steps.causeTime, { ran: time('run_ns'), took: time('ns'), waited: time('wait_ns') }) + quotaOut,
			});
		}
	}

	if (findings.length === 0) {
		findings.push({
			severity: 'info',
			title: tpl(ui.healthy, { mean: fixed(p.summary.mspt_mean, 2) }),
			detail: tpl(ui.margin, { pct: fixed(p.summary.mspt_mean / budgetMs * 100, 1), budget: fixed(budgetMs), p99: fixed(p.summary.mspt_p99, 2) }),
		});
	}

	return findings.slice(0, 6);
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
export async function parseUploadedFile(file: File, locale: Locale = 'en'): Promise<CalciteProfile> {
	const ui = profileText(locale);
	const buf = await file.arrayBuffer();
	const bytes = new Uint8Array(buf);
	// Decode the same JSON for local files and /perf archives so errors use the selected language.
	const zipped = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
	const text = zipped ? await extractJsonFromPerfZip(bytes).catch(() => null) : new TextDecoder().decode(bytes);
	if (text === null) throw new Error(ui.zipError);
	let parsed: unknown;
	try {
		parsed = JSON.parse(text);
	} catch {
		throw new Error(ui.jsonError);
	}
	const valid = validateProfile(parsed);
	if (!valid) {
		throw new Error(ui.schemaError);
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

async function extractJsonFromPerfZip(bytes: Uint8Array): Promise<string | null> {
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

		if (name !== 'server/profile.json') continue;
		if (localOff + 30 > bytes.length || dv.getUint32(localOff, true) !== 0x04034b50) continue;
		const lNameLen = dv.getUint16(localOff + 26, true);
		const lExtraLen = dv.getUint16(localOff + 28, true);
		const dataStart = localOff + 30 + lNameLen + lExtraLen;
		const slice = bytes.subarray(dataStart, dataStart + compSize);
		let rawBytes: Uint8Array;
		if (method === 0) rawBytes = slice;
		else if (method === 8) rawBytes = await inflateRaw(slice);
		else continue;

		return dec.decode(rawBytes);
	}
	return null;
}

/** Compact deterministic sample profile so visitors can explore the viewer without a server. */
export function makeSampleProfile(): CalciteProfile {
	const tickCount = 240;
	const firstTick = 184200;
	const baseAt = Date.now() - 12_000;
	const ticks: ProfileTick[] = [];
	const spikes: ProfileSpike[] = [];
	const phaseTotals = new Array<number>(TICK_PHASE_IDS.length).fill(0);
	const phaseMax = new Array<number>(TICK_PHASE_IDS.length).fill(0);
	let totalWork = 0;
	let seed = 123456;
	const rand = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 4294967296;
	};
	const baseNs = [240e3, 120e3, 640e3, 510e3, 3.1e6, 200e3, 7.2e6, 3.2e6, 1.3e6, 0, 290e3];
	for (let i = 0; i < tickCount; i++) {
		const isAutosave = i === 150;
		const isSpike = i === 64 || i === 196;
		const isJournal = i % 5 === 0;
		const wave = 1 + 0.16 * Math.sin(i / 14);
		const p = baseNs.map((b, j) => {
			if (j === 6) return Math.round(((isSpike ? 51e6 : b) + rand() * 2e6) * wave);
			if (j === 9) return isAutosave ? 18_400_000 : isJournal ? 420_000 : 0;
			return Math.round(b * (0.85 + rand() * 0.3) * (j === 4 ? wave : 1));
		});
		const ns = p.reduce((a, b) => a + b, 0);
		totalWork += ns;
		const flags = (isAutosave ? FLAG_AUTOSAVE : 0) | (isJournal ? FLAG_JOURNAL : 0) | (ns >= 50e6 ? FLAG_SPIKE : 0);
		for (let j = 0; j < p.length; j++) {
			phaseTotals[j] += p[j];
			if (p[j] > phaseMax[j]) phaseMax[j] = p[j];
		}
		ticks.push({ t: firstTick + i, ns, flags, p });
		if (ns >= 50e6 || isAutosave) {
			let dom = 0;
			for (let j = 1; j < p.length; j++) if (p[j] > p[dom]) dom = j;
			spikes.push({ t: firstTick + i, at_ms: baseAt + i * 50, ns, flags, dominant: TICK_PHASE_IDS[dom], p });
		}
	}
	const sorted = ticks.map((x) => x.ns).sort((a, b) => a - b);
	const ent = phaseTotals[6], be = phaseTotals[7], chk = phaseTotals[4];
	const leaf = (name: string, total_ns: number, calls: number, max_ns: number): ProfileTreeNode => ({ name, total_ns, self_ns: total_ns, calls, max_ns, children: [] });
	const entities: ProfileEntityRow[] = [
		{ type: 'minecraft:villager', dim: 'minecraft:overworld', total_ns: Math.round(ent * 0.5), calls: 318 * tickCount, max_ns: 3_800_000, count: 318 },
		{ type: 'minecraft:zombie', dim: 'minecraft:overworld', total_ns: Math.round(ent * 0.16), calls: 74 * tickCount, max_ns: 920_000, count: 74 },
		{ type: 'minecraft:item', dim: 'minecraft:overworld', total_ns: Math.round(ent * 0.14), calls: 412 * tickCount, max_ns: 410_000, count: 412 },
		{ type: 'minecraft:piglin', dim: 'minecraft:the_nether', total_ns: Math.round(ent * 0.12), calls: 62 * tickCount, max_ns: 1_150_000, count: 62 },
		{ type: 'minecraft:iron_golem', dim: 'minecraft:overworld', total_ns: Math.round(ent * 0.08), calls: 24 * tickCount, max_ns: 740_000, count: 24 },
	];
	const blockEntities: ProfileEntityRow[] = [
		{ type: 'minecraft:hopper', dim: 'minecraft:overworld', total_ns: Math.round(be * 0.58), calls: 640 * tickCount, max_ns: 620_000, count: 640 },
		{ type: 'minecraft:furnace', dim: 'minecraft:overworld', total_ns: Math.round(be * 0.22), calls: 128 * tickCount, max_ns: 280_000, count: 128 },
		{ type: 'minecraft:mob_spawner', dim: 'minecraft:overworld', total_ns: Math.round(be * 0.12), calls: 14 * tickCount, max_ns: 450_000, count: 14 },
		{ type: 'minecraft:hopper', dim: 'minecraft:the_nether', total_ns: Math.round(be * 0.08), calls: 94 * tickCount, max_ns: 310_000, count: 94 },
	];
	const functions: ProfileFunctionRow[] = [
		{ id: 'smp:tick_hud', total_ns: Math.round(phaseTotals[2] * 0.65), calls: tickCount, max_ns: 690_000 },
		{ id: 'smp:region_guards', total_ns: Math.round(phaseTotals[2] * 0.35), calls: tickCount, max_ns: 410_000 },
	];
	const chunks: ProfileChunkRow[] = [
		{ dim: 'minecraft:overworld', x: 12, z: -4, total_ns: Math.round(totalWork * 0.28), entities_ns: Math.round(ent * 0.36), be_ns: Math.round(be * 0.44), chunk_ns: Math.round(chk * 0.08), entities: 164, block_entities: 248 },
		{ dim: 'minecraft:overworld', x: 13, z: -4, total_ns: Math.round(totalWork * 0.13), entities_ns: Math.round(ent * 0.16), be_ns: Math.round(be * 0.19), chunk_ns: Math.round(chk * 0.05), entities: 86, block_entities: 112 },
		{ dim: 'minecraft:overworld', x: 12, z: -3, total_ns: Math.round(totalWork * 0.09), entities_ns: Math.round(ent * 0.1), be_ns: Math.round(be * 0.14), chunk_ns: Math.round(chk * 0.04), entities: 54, block_entities: 84 },
		{ dim: 'minecraft:overworld', x: 0, z: 0, total_ns: Math.round(totalWork * 0.07), entities_ns: Math.round(ent * 0.08), be_ns: Math.round(be * 0.09), chunk_ns: Math.round(chk * 0.06), entities: 48, block_entities: 62 },
		{ dim: 'minecraft:overworld', x: -3, z: 2, total_ns: Math.round(totalWork * 0.05), entities_ns: Math.round(ent * 0.06), be_ns: Math.round(be * 0.05), chunk_ns: Math.round(chk * 0.05), entities: 39, block_entities: 34 },
		{ dim: 'minecraft:the_nether', x: 2, z: -1, total_ns: Math.round(totalWork * 0.07), entities_ns: Math.round(ent * 0.11), be_ns: Math.round(be * 0.08), chunk_ns: Math.round(chk * 0.04), entities: 62, block_entities: 94 },
	];
	const owEnt = entities.filter((e) => e.dim === 'minecraft:overworld');
	const owBe = blockEntities.filter((b) => b.dim === 'minecraft:overworld');
	const tree: ProfileTreeNode = {
		name: 'tick', total_ns: totalWork, self_ns: phaseTotals[10], calls: tickCount, max_ns: sorted[sorted.length - 1],
		children: [
			{
				name: 'level:minecraft:overworld', total_ns: Math.round((ent + be + chk + phaseTotals[3] + phaseTotals[5]) * 0.88), self_ns: 0, calls: tickCount, max_ns: Math.round(sorted[sorted.length - 1] * 0.84),
				children: [
					{ name: 'entities', total_ns: Math.round(ent * 0.88), self_ns: Math.round(ent * 0.04), calls: tickCount, max_ns: phaseMax[6], children: owEnt.map((e) => leaf(e.type, e.total_ns, e.calls, e.max_ns)) },
					{ name: 'block_entities', total_ns: Math.round(be * 0.92), self_ns: Math.round(be * 0.03), calls: tickCount, max_ns: phaseMax[7], children: owBe.map((b) => leaf(b.type, b.total_ns, b.calls, b.max_ns)) },
					{ name: 'chunks', total_ns: Math.round(chk * 0.86), self_ns: Math.round(chk * 0.08), calls: tickCount, max_ns: phaseMax[4], children: [leaf('natural_spawning', Math.round(chk * 0.44), tickCount, 0), leaf('random_ticks', Math.round(chk * 0.34), tickCount, 0)] },
					leaf('block_ticks', phaseTotals[3], tickCount, phaseMax[3]),
					leaf('block_events', phaseTotals[5], tickCount, phaseMax[5]),
				],
			},
			{
				name: 'level:minecraft:the_nether', total_ns: Math.round((ent + be + chk) * 0.12), self_ns: 0, calls: tickCount, max_ns: Math.round(sorted[sorted.length - 1] * 0.12),
				children: [
					leaf('entities', Math.round(ent * 0.12), tickCount, Math.round(phaseMax[6] * 0.15)),
					leaf('block_entities', Math.round(be * 0.08), tickCount, Math.round(phaseMax[7] * 0.1)),
				],
			},
			leaf('network', phaseTotals[8], tickCount, phaseMax[8]),
			{ name: 'functions', total_ns: phaseTotals[2], self_ns: 0, calls: tickCount, max_ns: phaseMax[2], children: functions.map((f) => leaf(f.id, f.total_ns, f.calls, f.max_ns)) },
			leaf('persistence', phaseTotals[9], 49, phaseMax[9]),
			leaf('between', phaseTotals[0], tickCount, phaseMax[0]),
			leaf('scheduled', phaseTotals[1], tickCount, phaseMax[1]),
		],
	};
	return {
		format: 'calcite-profile', version: 1, created_at: baseAt, duration_ms: 12_000, tick_count: tickCount, kept_ticks: tickCount, first_tick: firstTick, only_ticks_over_ms: 0,
		server: { brand: 'calcite', mc_version: '26.4', calcite_commit: 'sample', calcite_tag: '', os: 'linux', arch: 'x86_64', cpus: 16, tick_rate: 20, view_distance: 12, sim_distance: 10, chunk_workers: 15, players: 28, max_players: 100, cpu_pct: 24.8, rss_bytes: 386 * 1024 * 1024, memory_limit_bytes: 16 * 1024 * 1024 * 1024, uptime_ms: 14_820_000 },
		summary: { tps_avg: 19.8, tps_5s: 20.0, tps_1m: 19.8, tps_5m: 19.9, tps_15m: 20.0, mspt_mean: totalWork / tickCount / 1e6, mspt_min: sorted[0] / 1e6, mspt_p50: sorted[Math.floor(sorted.length / 2)] / 1e6, mspt_p95: sorted[Math.floor((sorted.length - 1) * 0.95)] / 1e6, mspt_p99: sorted[Math.floor((sorted.length - 1) * 0.99)] / 1e6, mspt_max: sorted[sorted.length - 1] / 1e6, spike_count: spikes.filter((s) => (s.flags & FLAG_SPIKE) !== 0).length, spike_threshold_ms: 50, total_work_ns: totalWork },
		phases: TICK_PHASE_IDS.map((id, i) => ({ id, label: PHASE_META[id].label, total_ns: phaseTotals[i], max_ns: phaseMax[i], ticks: tickCount })),
		tree, entities, block_entities: blockEntities, functions, chunks,
		dimensions: [
			{ id: 'minecraft:overworld', loaded_chunks: 1842, ticking_chunks: 612, entities: 1120, block_entities: 860, pending_block_ticks: 42, pending_fluid_ticks: 9, chunks_away: 0 },
			{ id: 'minecraft:the_nether', loaded_chunks: 320, ticking_chunks: 118, entities: 94, block_entities: 106, pending_block_ticks: 6, pending_fluid_ticks: 2, chunks_away: 0 },
		],
		worldgen: { strongholds_ns: 0, starts_ns: 48e6, biomes_ns: 135e6, terrain_ns: 1_240e6, features_ns: 520e6, finish_ns: 92e6 },
		ticks, spikes,
	};
}
