// The plugin store's strings. Templates name their values in braces: fill('{n} matches', { n }).

import type { EventType } from '@/lib/store/admin';
import type { Badge, Capability, Target } from '@/lib/store/directory';

export interface StoreDict {
	meta: { title: string; description: string };
	tabs: { plugins: string; ports: string; label: string };
	search: { label: string; plugins: string; ports: string; one: string; many: string };
	featured: { plugins: string; ports: string; previous: string; next: string; viewPlugin: string; viewPort: string; preview: string };
	browse: {
		heading: string;
		results: string;
		saved: string;
		filters: string;
		savedToggle: string;
		sortLabel: string;
		sort: { trending: string; best: string; popular: string; updated: string; name: string };
		layout: string;
		density: { list: string; large: string; normal: string; compact: string };
		all: string;
		facets: { category: string; tag: string; mc: string; trust: string; target: string };
		remove: string;
		clear: string;
		projects: string;
		noPlugins: string;
		noPorts: string;
		clearAll: string;
		noSavedPlugins: string;
		noSavedPorts: string;
		browseAll: string;
	};
	card: { downloads: string; save: string; saved: string; unsave: string; saveNamed: string; more: string; less: string };
	clients: { vanilla: string };
	port: { unofficial: string; confirmed: string };
	badges: Record<Badge | 'Verified CI Build', string>;
	page: {
		downloads: string;
		source: string;
		homepage: string;
		issues: string;
		compatibility: string;
		requirements: string;
		minecraft: string;
		calcite: string;
		serverDependencies: string;
		none: string;
		serverOwner: string;
		players: string;
		calciteVersion: string;
		minecraftProtocol: string;
		minecraftVersion: string;
		dependencies: string;
		noClientInstall: string;
		original: string;
		onHost: string;
		authors: string;
		maintainers: string;
		license: string;
		commands: string;
		releases: string;
		releaseDetails: string;
		pluginApi: string;
		size: string;
		signature: string;
		sha256: string;
		console: string;
		version: string;
		install: string;
		updateAll: string;
		copy: string;
		copied: string;
		copyFailed: string;
		copyNamed: string;
		preview: string;
		trust: string;
		means: Record<Badge | 'Verified CI Build', string>;
		trustNative: string;
		capabilities: string;
		grant: string;
	};
	capabilities: Record<Capability, string>;
	targets: Record<Target, string>;
	gallery: { label: string; enlarge: string; shot: string; previous: string; next: string; prev: string; nextShort: string; close: string; video: string; play: string };
	player: {
		label: string;
		close: string;
		play: string;
		pause: string;
		replay: string;
		mute: string;
		unmute: string;
		fullscreen: string;
		exitFullscreen: string;
		seek: string;
		volume: string;
		speed: string;
		speedNamed: string;
		buffering: string;
		unavailable: string;
		resume: string;
		noFullscreen: string;
	};
	units: { b: string; kb: string; mb: string };
	admin: AdminDict;
}

/** The admin pages: reviews, webhooks and featured shelves. */
export interface AdminDict {
	title: string;
	nav: string;
	reviews: string;
	webhooks: string;
	featured: string;
	refresh: string;
	signIn: string;
	notAdmin: string;
	offline: string;
	failed: string;
	required: string;
	optional: string;
	yes: string;
	no: string;
	account: string;
	providers: { github: string };
	awaiting: string;
	recent: string;
	noPending: string;
	noReleases: string;
	states: { pending: string; approved: string; rejected: string };
	original: string;
	authors: string;
	permission: string;
	status: string;
	notes: string;
	reviewFeedback: string;
	decidedBy: string;
	decided: string;
	official: string;
	published: string;
	revoked: string;
	bundle: string;
	size: string;
	sha256: string;
	route: string;
	routes: { manual: string; byo_ci: string; verified_ci: string };
	ci: {
		heading: string;
		repository: string;
		owner: string;
		commit: string;
		workflow: string;
		run: string;
		verified: string;
		workflowCommit: string;
		event: string;
		refType: string;
		protected: string;
	};
	targets: string;
	capabilities: string;
	entry: string;
	feedback: string;
	approve: string;
	reject: string;
	approved: string;
	rejected: string;
	publish: string;
	revoke: string;
	confirmRevoke: string;
	publishedNow: string;
	revokedNow: string;
	destinations: string;
	noHooks: string;
	pause: string;
	resume: string;
	paused: string;
	rotate: string;
	delete: string;
	confirmDelete: string;
	cancel: string;
	addHook: string;
	name: string;
	namePlaceholder: string;
	destination: string;
	events: string;
	saveHook: string;
	pickEvent: string;
	hookSaved: string;
	hookDeleted: string;
	secretRotated: string;
	retried: string;
	secret: string;
	copy: string;
	copied: string;
	copyFailed: string;
	deliveries: string;
	noDeliveries: string;
	connectionFailed: string;
	queued: string;
	attempt: string;
	attempts: string;
	retry: string;
	activity: string;
	noEvents: string;
	types: Record<EventType, string>;
	noShelves: string;
	addShelf: string;
	removeShelf: string;
	shelfId: string;
	ranked: string;
	items: string;
	itemPlaceholder: string;
	add: string;
	up: string;
	down: string;
	remove: string;
	save: string;
	shelvesSaved: string;
	shelfN: string;
	problems: { shelves: string; items: string; id: string; duplicateId: string; title: string; duplicateItem: string };
}

export const STORE_EN: StoreDict = {
	meta: { title: 'Plugin store', description: 'Plugins and mod ports for Calcite servers.' },
	tabs: { plugins: 'Plugins', ports: 'Mod Ports', label: 'Directory sections' },
	search: { label: 'Search', plugins: 'Search plugins', ports: 'Search mod ports', one: '{n} match', many: '{n} matches' },
	featured: {
		plugins: 'Featured plugins',
		ports: 'Featured mod ports',
		previous: 'Previous feature',
		next: 'Next feature',
		viewPlugin: 'View plugin',
		viewPort: 'View port',
		preview: 'Preview {n}',
	},
	browse: {
		heading: 'Browse',
		results: 'Results',
		saved: 'Saved',
		filters: 'Filters',
		savedToggle: 'Saved',
		sortLabel: 'Sort by',
		sort: { trending: 'Trending', best: 'Best match', popular: 'Most downloaded', updated: 'Recently updated', name: 'Name (A-Z)' },
		layout: 'Layout',
		density: { list: 'List', large: 'Large grid', normal: 'Standard grid', compact: 'Compact grid' },
		all: 'All',
		facets: { category: 'Category', tag: 'Tags', mc: 'Minecraft version', trust: 'Trust', target: 'Platform' },
		remove: 'Remove {label}: {value}',
		clear: 'Clear filters',
		projects: 'Projects',
		noPlugins: 'No plugins found',
		noPorts: 'No ports found',
		clearAll: 'Clear search and filters',
		noSavedPlugins: 'No saved plugins',
		noSavedPorts: 'No saved Mod Ports',
		browseAll: 'Browse all',
	},
	card: { downloads: 'Downloads', save: 'Save', saved: 'Saved', unsave: 'Remove from saved', saveNamed: 'Save {name}', more: '+{n} more', less: 'Less' },
	clients: { vanilla: 'Vanilla client' },
	port: { unofficial: 'Unofficial', confirmed: 'Confirmed official' },
	badges: { 'WASM Sandboxed': 'WASM Sandboxed', 'Safe Native Calx': 'Safe Native Calx', 'Trusted Native': 'Trusted Native', 'Verified CI Build': 'Verified CI Build' },
	page: {
		downloads: '{n} downloads',
		source: 'Source',
		homepage: 'Homepage',
		issues: 'Issues',
		compatibility: 'Compatibility',
		requirements: 'Requirements',
		minecraft: 'Minecraft',
		calcite: 'Calcite',
		serverDependencies: 'Server dependencies',
		none: 'None',
		serverOwner: 'Server owner',
		players: 'Players',
		calciteVersion: 'Calcite {v}',
		minecraftProtocol: 'Minecraft {v} (protocol {p})',
		minecraftVersion: 'Minecraft {v}',
		dependencies: 'Dependencies: {list}',
		noClientInstall: 'No client install',
		original: 'Original project',
		onHost: '{name} on {host}',
		authors: 'Authors',
		maintainers: 'Port maintainers',
		license: 'License or permission',
		commands: 'Commands',
		releases: 'Releases',
		releaseDetails: 'Release details',
		pluginApi: 'Plugin API',
		size: 'Size',
		signature: 'Directory signature',
		sha256: 'SHA-256',
		console: 'Server console',
		version: 'Plugin version',
		install: 'Install',
		updateAll: 'Update all plugins',
		copy: 'copy',
		copied: 'copied',
		copyFailed: 'copy failed',
		copyNamed: 'Copy {cmd} command',
		preview: 'Preview only. Installs and updates aren’t live.',
		trust: 'Trust',
		means: {
			'WASM Sandboxed': 'Runs with limited memory and access only to the capabilities you allow.',
			'Safe Native Calx': 'Built without unsafe Calx or C code, but runs inside the server without a sandbox.',
			'Trusted Native': 'Native code that uses unsafe Calx or C libraries. It can do anything the server process can.',
			'Verified CI Build': 'The directory verified the source commit and build workflow.',
		},
		trustNative: 'To load native code, add {id} to {setting} only if you trust this binary.',
		capabilities: 'Capabilities',
		grant: '(grant required for WASM)',
	},
	capabilities: {
		events: 'Reacts to game events',
		commands: 'Adds commands',
		world_write: 'Changes blocks and entities',
		player_admin: 'Manages players (permissions, kicks, gamemode)',
		persistence: 'Saves data with players, chunks and worlds',
		messaging: 'Sends messages between regions',
		virtual: 'Shows players blocks, entities or menus that only they see',
		files: 'Reads and writes files in its own folder',
		sqlite: 'Keeps its own SQLite database',
		registries: 'Adds new blocks, items or entity types',
		providers: 'Replaces a game system, such as world generation',
		dynamic_worlds: 'Creates and unloads worlds while running',
		console: 'Runs console commands',
		net_http: 'Makes web requests to the internet',
		sockets: 'Opens network ports and connections',
		raw_packets: 'Reads, changes and drops the packets players send and are sent',
		auth: 'Handles player logins',
		modded_clients: 'Talks to modded clients',
	},
	targets: {
		'linux-x64': 'Linux x64',
		'linux-arm64': 'Linux ARM64',
		'windows-x64': 'Windows x64',
		'windows-arm64': 'Windows ARM64',
		'macos-arm64': 'macOS Apple silicon',
		'macos-x64': 'macOS Intel',
		'plugin.wasm': 'WASM, any platform',
	},
	gallery: {
		label: '{name} gallery',
		enlarge: 'Enlarge screenshot {n}',
		shot: 'Screenshot {n}',
		previous: 'Previous screenshot',
		next: 'Next screenshot',
		prev: 'Previous',
		nextShort: 'Next',
		close: 'Close',
		video: 'Video',
		play: 'Play {name} video',
	},
	player: {
		label: '{name} video',
		close: 'Close video',
		play: 'Play',
		pause: 'Pause',
		replay: 'Replay',
		mute: 'Mute',
		unmute: 'Unmute',
		fullscreen: 'Fullscreen',
		exitFullscreen: 'Exit fullscreen',
		seek: 'Seek',
		volume: 'Volume',
		speed: 'Playback speed',
		speedNamed: 'Playback speed {rate}',
		buffering: 'Buffering',
		unavailable: 'Video unavailable',
		resume: 'Press play to resume',
		noFullscreen: 'Fullscreen unavailable',
	},
	units: { b: '{n} B', kb: '{n} KB', mb: '{n} MB' },
	admin: {
		title: 'Store admin',
		nav: 'Store admin',
		reviews: 'Reviews',
		webhooks: 'Webhooks',
		featured: 'Featured',
		refresh: 'Refresh',
		signIn: 'Sign in',
		notAdmin: 'This account isn’t an admin.',
		offline: 'Can’t reach the directory service.',
		failed: 'Request failed.',
		required: 'Required',
		optional: 'Optional',
		yes: 'Yes',
		no: 'No',
		account: '{provider} {id}',
		providers: { github: 'GitHub' },
		awaiting: 'Awaiting approval',
		recent: 'Recent decisions',
		noPending: 'No pending reviews',
		noReleases: 'No releases',
		states: { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' },
		original: 'Original mod',
		authors: 'Authors',
		permission: 'Permission',
		status: 'Status',
		notes: 'Inspection notes',
		reviewFeedback: 'Review feedback',
		decidedBy: 'Decided by',
		decided: 'Decided',
		official: 'Official',
		published: 'Published',
		revoked: 'Revoked',
		bundle: 'Bundle details',
		size: 'Size',
		sha256: 'SHA-256',
		route: 'Route',
		routes: { manual: 'Manual upload', byo_ci: 'Own CI', verified_ci: 'Verified CI' },
		ci: {
			heading: 'CI source',
			repository: 'Repository ID',
			owner: 'Owner ID',
			commit: 'Commit',
			workflow: 'Workflow',
			run: 'Run ID',
			verified: 'Verified build',
			workflowCommit: 'Workflow commit',
			event: 'Event',
			refType: 'Ref type',
			protected: 'Protected ref',
		},
		targets: 'Targets',
		capabilities: 'Capabilities',
		entry: 'Draft entry',
		feedback: 'Feedback',
		approve: 'Approve',
		reject: 'Reject',
		approved: '{name} v{version} approved',
		rejected: '{name} v{version} rejected',
		publish: 'Publish',
		revoke: 'Revoke',
		confirmRevoke: 'Revoke for good',
		publishedNow: '{name} v{version} published',
		revokedNow: '{name} v{version} revoked',
		destinations: 'Destinations',
		noHooks: 'No webhooks',
		pause: 'Pause',
		resume: 'Resume',
		paused: 'Paused',
		rotate: 'Rotate secret',
		delete: 'Delete',
		confirmDelete: 'Delete and drop pending retries',
		cancel: 'Cancel',
		addHook: 'Add webhook',
		name: 'Name',
		namePlaceholder: 'Release notifications',
		destination: 'Destination',
		events: 'Events',
		saveHook: 'Save webhook',
		pickEvent: 'Select at least one event.',
		hookSaved: 'Webhook saved',
		hookDeleted: 'Webhook deleted',
		secretRotated: 'Secret rotated',
		retried: 'Delivery queued',
		secret: 'Signing secret',
		copy: 'Copy',
		copied: 'Copied',
		copyFailed: 'Copy failed',
		deliveries: 'Deliveries',
		noDeliveries: 'No deliveries',
		connectionFailed: 'Connection failed',
		queued: 'Queued',
		attempt: '{n} attempt',
		attempts: '{n} attempts',
		retry: 'Retry',
		activity: 'Activity',
		noEvents: 'No events',
		types: {
			'project.created': 'Project created',
			'project.updated': 'Listing changed',
			'release.created': 'First release',
			'release.updated': 'Release updated',
			'review.requested': 'Approval required',
			'review.approved': 'Approved',
			'review.rejected': 'Rejected',
		},
		noShelves: 'No shelves',
		addShelf: 'Add shelf',
		removeShelf: 'Remove shelf',
		shelfId: 'Shelf ID',
		ranked: 'Ranked',
		items: 'Plugin IDs',
		itemPlaceholder: 'plugin-id',
		add: 'Add',
		up: 'Move {id} up',
		down: 'Move {id} down',
		remove: 'Remove {id}',
		save: 'Save shelves',
		shelvesSaved: 'Shelves saved',
		shelfN: 'Shelf {n}',
		problems: {
			shelves: 'At most {n} shelves',
			items: '{shelf}: 1 to {n} plugins',
			id: '{shelf}: the ID takes lowercase letters, digits and hyphens, starts with a letter, and is at most {n} bytes',
			duplicateId: 'Shelf ID {id} is used more than once',
			title: '{shelf}: the {language} title needs 1 to {n} characters',
			duplicateItem: '{shelf}: {item} is listed more than once',
		},
	},
};

/** A template with its {names} filled in. */
export function fill(template: string, values: Record<string, string | number>): string {
	return template.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all));
}
