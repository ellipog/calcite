// The signed directory index as plugins/directory/index-v1.schema.json and entry-v1.schema.json
// define it, and what the store reads from it. Every string in here comes from a publisher's
// bundle or listing, so the pages render it as text and link only https addresses (see safe.ts).

export type Badge = 'WASM Sandboxed' | 'Safe Native Calx' | 'Trusted Native';
export type NativeBadge = Exclude<Badge, 'WASM Sandboxed'>;

export const TARGETS = ['linux-x64', 'linux-arm64', 'windows-x64', 'windows-arm64', 'macos-arm64', 'macos-x64', 'plugin.wasm'] as const;
export type Target = (typeof TARGETS)[number];

export type Capability =
	| 'events'
	| 'commands'
	| 'world_write'
	| 'player_admin'
	| 'persistence'
	| 'messaging'
	| 'virtual'
	| 'files'
	| 'sqlite'
	| 'registries'
	| 'providers'
	| 'dynamic_worlds'
	| 'console'
	| 'net_http'
	| 'sockets'
	| 'raw_packets'
	| 'auth'
	| 'modded_clients';

export interface ClientMod {
	mod: string;
	mod_version: string;
	loader: string;
	loader_version: string;
	dependencies: Record<string, string>;
}

export interface CompatibilityRow {
	mc_version: string;
	protocol: number;
	server: { calcite_version: string; dependencies: Record<string, string> };
	players: 'no_client_install' | ClientMod;
}

export interface PortInfo {
	upstream: string;
	project_page: string;
	authors: string[];
	maintainers: string[];
	license_or_permission: string;
	status: 'unofficial' | 'confirmed_official';
}

export interface Signature {
	algorithm: 'Ed25519';
	key_id: string;
	type: 'entry' | 'index';
	directory: string;
	hex: string;
}

export interface Entry {
	schema_version: 1;
	free: true;
	approval: { decision: 'manually_approved'; id: string; version: string; sha256: string; size: number };
	name: string;
	submission: 'manual' | 'byo_ci';
	provenance_badge?: 'Verified CI Build';
	api_version: string;
	targets: { 'plugin.wasm'?: 'WASM Sandboxed' } & Partial<Record<Exclude<Target, 'plugin.wasm'>, NativeBadge>>;
	capabilities: Capability[];
	compatibility: CompatibilityRow[];
	port?: PortInfo;
	signature: Signature;
}

export interface DirectoryIndex {
	schema_version: 1;
	sequence: number;
	issued: number;
	expires: number;
	releases: { order: number; entry: Entry }[];
	withdrawn: { order: number; id: string; version: string; sha256: string }[];
	signature: Signature;
}

/** One published release of a project, newest publication first within its project. */
export interface Release {
	order: number;
	entry: Entry;
}

// Strongest isolation first. A listing shows the weakest badge any of its builds carries.
export const BADGES: readonly Badge[] = ['WASM Sandboxed', 'Safe Native Calx', 'Trusted Native'];

/** Each distinct badge across the release's builds, strongest first. */
export function badgesOf(entry: Entry): Badge[] {
	const used = new Set<Badge>(Object.values(entry.targets) as Badge[]);
	return BADGES.filter((b) => used.has(b));
}

/** The weakest badge of any build in the release: what the listing shows. */
export function weakestBadge(entry: Entry): Badge {
	const all = badgesOf(entry);
	return all[all.length - 1] ?? 'WASM Sandboxed';
}

/** The build a server on `target` loads: its native build if there is one, else the WASM one. */
export function buildFor(entry: Entry, target: Target): Badge | undefined {
	const targets = entry.targets as Partial<Record<Target, Badge>>;
	return targets[target] ?? targets['plugin.wasm'];
}

/** Where the build with `badge` runs, in schema order: each system whose server loads it, or only
 *  `plugin.wasm` when the release has no native build, since WASM then runs on every system. A
 *  system with a native build loads that, never the WASM one beside it. */
export function runsOn(entry: Entry, badge: Badge): Target[] {
	const systems = TARGETS.filter((t) => t !== 'plugin.wasm');
	if (systems.every((t) => entry.targets[t] === undefined)) {
		return entry.targets['plugin.wasm'] === badge ? ['plugin.wasm'] : [];
	}
	return systems.filter((t) => buildFor(entry, t) === badge);
}

/** Each badge of a build some server loads, strongest first. */
export function loadedBadges(entry: Entry): Badge[] {
	return badgesOf(entry).filter((b) => runsOn(entry, b).length > 0);
}

export const mcVersions = (entry: Entry) => [...new Set(entry.compatibility.map((c) => c.mc_version))];

/** Every project's published releases that aren't withdrawn, newest publication first, keyed by
 *  approval ID. */
export function projects(index: DirectoryIndex): Map<string, Release[]> {
	const gone = new Set(index.withdrawn.map((w) => `${w.id}@${w.version}@${w.sha256}`));
	const out = new Map<string, Release[]>();
	for (const r of [...index.releases].sort((a, b) => b.order - a.order)) {
		const a = r.entry.approval;
		if (gone.has(`${a.id}@${a.version}@${a.sha256}`)) continue;
		const id = r.entry.approval.id;
		const list = out.get(id);
		if (list) list.push(r);
		else out.set(id, [r]);
	}
	return out;
}
