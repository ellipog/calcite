// The signed directory index as plugins/directory/index-v1.schema.json and entry-v1.schema.json
// define it, and what the store reads from it. Every string in here comes from a publisher's
// bundle or listing, so the pages render it as text and link only https addresses (see safe.ts).

export type Badge = 'WASM Sandboxed' | 'Safe Native Calx' | 'Trusted Native';
export type NativeBadge = Exclude<Badge, 'WASM Sandboxed'>;

export const TARGETS = ['linux-x64', 'linux-arm64', 'windows-x64', 'windows-arm64', 'macos-arm64', 'macos-x64', 'plugin.wasm'] as const;
export type Target = (typeof TARGETS)[number];

/** Each capability a plugin may ask for, and who gets it with require-trusted-plugins on: whoever
 *  asked, a trusted plugin, or only a plugin the server's owner grants it. tools/check_docs.calx
 *  holds this list and the texts in every language to src/plugin/capabilities.calx. */
export const CAPABILITIES = {
	events: 'asked',
	commands: 'asked',
	world_write: 'asked',
	player_admin: 'asked',
	persistence: 'asked',
	messaging: 'asked',
	virtual: 'asked',
	files: 'asked',
	sqlite: 'asked',
	registries: 'trusted',
	providers: 'trusted',
	dynamic_worlds: 'trusted',
	console: 'trusted',
	net_http: 'trusted',
	sockets: 'trusted',
	raw_packets: 'trusted',
	auth: 'trusted',
	modded_clients: 'trusted',
	session_op: 'owner',
	management_rpc: 'trusted',
	moderation: 'trusted',
	mine_as_player: 'owner',
	protect_mining: 'owner',
	action_audit: 'owner',
	udp_listen: 'owner',
	mine_from_origin: 'owner',
	mining_observer: 'owner',
	visibility_control: 'owner',
	reserved_loot: 'owner',
	whole_world: 'trusted',
	data_folder: 'trusted',
	hold_tick: 'trusted',
	web: 'trusted',
	live: 'trusted',
	ore_settings: 'owner',
	broadcast_filter: 'owner',
	pause_hold: 'owner',
	tcp_listen: 'owner',
	world_files: 'trusted',
	server_log: 'trusted',
	recovery_read: 'owner',
	recovery_history: 'owner',
	recovery_write: 'owner',
	recovery_compensate: 'owner',
} as const;
export type Capability = keyof typeof CAPABILITIES;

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
	summary: string;
	category: string;
	tags?: string[];
	license?: string;
	links?: { homepage?: string; source?: string; issues?: string };
	/** The release's notes. */
	notes?: string;
	/** Who published it, as the directory knew them then. The pages show the publisher's name now instead. */
	creator?: { provider: 'github'; account_id: string; login?: string; name?: string };
	submission: 'manual' | 'byo_ci';
	provenance_badge?: 'Verified CI Build';
	api_version: string;
	targets: { 'plugin.wasm'?: 'WASM Sandboxed' } & Partial<Record<Exclude<Target, 'plugin.wasm'>, NativeBadge>>;
	capabilities: Capability[];
	owner_granted_capabilities?: Capability[];
	compatibility: CompatibilityRow[];
	port?: PortInfo;
	signature: Signature;
}

export function listedCapabilities(entry: Pick<Entry, 'capabilities' | 'owner_granted_capabilities'>): Capability[] {
	return [...(entry.capabilities ?? []), ...(entry.owner_granted_capabilities ?? [])];
}

export interface DirectoryIndex {
	schema_version: 1;
	sequence: number;
	issued: number;
	expires: number;
	releases: { order: number; entry: Entry }[];
	withdrawn: { order: number; id: string; version: string; sha256: string; by?: 'creator' }[];
	signature: Signature;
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

/** The native build for `target`, falling back to WASM where there isn't one. */
export function buildFor(entry: Entry, target: Target): Badge | undefined {
	const targets = entry.targets as Partial<Record<Target, Badge>>;
	return targets[target] ?? targets['plugin.wasm'];
}

/** The targets a build with `badge` supports, in schema order. WASM is portable. */
export function runsOn(entry: Entry, badge: Badge): Target[] {
	return TARGETS.filter((t) => entry.targets[t] === badge);
}

/** Each badge of an available build, strongest first. */
export function loadedBadges(entry: Entry): Badge[] {
	return badgesOf(entry);
}

export const mcVersions = (entry: Entry) => [...new Set(entry.compatibility.map((c) => c.mc_version))];
