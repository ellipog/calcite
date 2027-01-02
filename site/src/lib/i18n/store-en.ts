// The plugin store's strings. Templates name their values in braces: fill('{n} matches', { n }).

import type { EventType } from '@/lib/store/admin';
import type { Metric } from '@/lib/store/analytics';
import type { Source } from '@/lib/store/visits';
import type { DraftField, ProfileField, ProjectStatus } from '@/lib/store/studio';
import type { Badge, Capability, Target } from '@/lib/store/directory';

export interface StoreDict {
	meta: { title: string; description: string; ports: string };
	tabs: { plugins: string; ports: string; label: string };
	creators: { empty: string; noProjects: string; title: string; project: string; projects: string; downloads: string; website: string; discord: string; x: string; unnamed: string; verified: string; verify: string; unverify: string };
	credits: {
		publisher: string;
		heading: string;
		intro: string;
		login: string;
		invite: string;
		pending: string;
		accepted: string;
		cancel: string;
		remove: string;
		inbox: string;
		consent: string;
		invitedBy: string;
		accept: string;
		decline: string;
		leave: string;
		sent: string;
		saved: string;
		unknown: string;
		conflict: string;
		limit: string;
		self: string;
		loadError: string;
		credited: string;
	};
	search: { label: string; plugins: string; ports: string; pluginsOf: string; portsOf: string; one: string; many: string };
	featured: { plugins: string; ports: string };
	event: { browse: string; browseOne: string };
	browse: {
		heading: string;
		loading: string;
		results: string;
		saved: string;
		filters: string;
		savedToggle: string;
		sortLabel: string;
		sort: { trending: string; best: string; popular: string; updated: string; name: string };
		layout: string;
		layouts: { list: string; grid: string };
		all: string;
		facets: { type: string; category: string; tag: string; mc: string; trust: string; target: string };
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
	card: { downloads: string; updated: string; save: string; saved: string; unsave: string; saveNamed: string; more: string; less: string };
	/** The line where the reader's browser translates the creators' texts. */
	translation: { start: string; rest: string; notes: string; loading: string; translating: string; partial: string; done: string; original: string; again: string; failed: string };
	clients: { vanilla: string };
	port: { tag: string; unofficial: string; confirmed: string };
	/** A creator's description when their profile has no bio. */
	byline: string;
	badges: Record<Badge | 'Verified CI Build', string>;
	page: {
		download: string;
		downloads: string;
		trailer: string;
		play: string;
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
		originalBy: string;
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
		downloadBundle: string;
		updateAll: string;
		copy: string;
		copied: string;
		copyFailed: string;
		copyNamed: string;
		older: string;
		guide: string;
		trust: string;
		means: Record<Badge | 'Verified CI Build', string>;
		trustNative: string;
		capabilities: string;
		grant: string;
		ownerGrant: string;
		alwaysGrant: string;
	};
	capabilities: Record<Capability, string>;
	targets: Record<Target, string>;
	gallery: { label: string; enlarge: string; shot: string; previous: string; next: string; prev: string; nextShort: string; close: string };
	player: {
		label: string;
		play: string;
		pause: string;
		replay: string;
		mute: string;
		unmute: string;
		seek: string;
		volume: string;
		speed: string;
		fullscreen: string;
		exitFullscreen: string;
		close: string;
		buffering: string;
		unavailable: string;
		resume: string;
		fullscreenUnavailable: string;
	};
	units: { b: string; kb: string; mb: string };
	admin: AdminDict;
	studio: StudioDict;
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
	optional: string;
	yes: string;
	no: string;
	account: string;
	providers: { github: string };
	awaiting: string;
	recent: string;
	noPending: string;
	mediaReview: string;
	mcp: string;
	adminKeys: string;
	expires: string;
	verified: string;
	noVerified: string;
	unverified: string;
	noMedia: string;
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
	takenDown: string;
	takenOut: string;
	withdrawnBy: string;
	anAdmin: string;
	reason: string;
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
	takeDown: string;
	confirmTakeDown: string;
	publishedNow: string;
	revokedNow: string;
	takenDownNow: string;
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
	shelves: string;
	shelfTitle: string;
	find: string;
	findPlaceholder: string;
	picked: string;
	move: string;
	notListed: string;
	noShelves: string;
	addShelf: string;
	removeShelf: string;
	ranked: string;
	remove: string;
	save: string;
	saved: string;
	event: string;
	addEvent: string;
	removeEvent: string;
	placement: string;
	placements: { feature: string; strip: string };
	starts: string;
	ends: string;
	art: string;
	problems: { items: string; title: string; dates: string; art: string };
}

/** The creator pages: projects, releases, media, performance, profile and publishing. */
export interface StudioDict {
	signIn: string;
	publishPlugin: string;
	publishFirst: string;
	title: string;
	nav: string;
	projects: string;
	performance: string;
	profile: string;
	publishing: string;
	statuses: Record<ProjectStatus, string>;
	releaseStates: { pending: string; approved: string; rejected: string; published: string; revoked: string; taken_down: string; taken_out: string };
	mediaStates: { pending: string; approved: string; rejected: string };
	all: string;
	filter: string;
	newProject: string;
	noProject: string;
	projectNav: string;
	tabs: { overview: string; releases: string; media: string; preview: string; listing: string };
	bundle: string;
	upload: string;
	uploadBundle: string;
	uploaded: string;
	history: string;
	releases: string;
	noReleases: string;
	withdraw: string;
	withdrawPrompt: string;
	withdrawn: string;
	removeProject: string;
	removePrompt: string;
	draftRemoved: string;
	takeOut: string;
	takeOutPrompt: string;
	takeOutKept: string;
	takeOutUploads: string;
	takeOutOffered: string;
	takeOutNothing: string;
	takeOutNeeded: string;
	tookOut: string;
	tookOutLate: string;
	typeFromBundle: string;
	build: string;
	minecraft: string;
	none: string;
	storeCard: string;
	viewInStore: string;
	mediaAfterApproval: string;
	anotherOwns: string;
	icon: string;
	gallery: string;
	iconFile: string;
	imageFile: string;
	addImages: string;
	imagesOnly: string;
	galleryRoom: string;
	uploadProgress: string;
	alt: string;
	mediaUploaded: string;
	mediaRemoved: string;
	moveUp: string;
	moveDown: string;
	banner: string;
	position: string;
	trailer: string;
	trailerFile: string;
	replace: string;
	trailerProblems: Record<'type' | 'size' | 'length' | 'frame', string>;
	fields: Record<DraftField | 'kind', string>;
	problems: { required: string; format: string; long: string; taken: string; tags: string; commands: string; link: string; license: string; hidden: string };
	chooseCategory: string;
	translations: string;
	tagsPlaceholder: string;
	description: string;
	createDraft: string;
	saveDraft: string;
	draftSaved: string;
	releaseNotes: string;
	gitTag: string;
	unsaved: string;
	undo: string;
	revert: string;
	discardPrompt: string;
	keepEditing: string;
	discard: string;
	downloadFile: string;
	profileFields: Record<ProfileField, string>;
	saveProfile: string;
	profileSaved: string;
	analytics: {
		project: string;
		allProjects: string;
		period: string;
		days: string;
		compare: string;
		export: string;
		metric: string;
		metrics: Record<Metric, string>;
		points: string;
		traffic: string;
		sources: Record<Source, string>;
		change: string;
		chart: string;
		thisPeriod: string;
		lastPeriod: string;
		events: string;
		noEvents: string;
		date: string;
	};
	publishingTab: {
		connection: string;
		endpoint: string;
		agent: string;
		keys: string;
		newKey: string;
		noKeys: string;
		token: string;
		created: string;
		revoke: string;
		confirmRevoke: string;
		keyIssued: string;
		revealKey: string;
		hideKey: string;
		keyRevoked: string;
		tools: string;
		required: string;
		stdioOnly: string;
		history: string;
	};
}

export const STORE_EN: StoreDict = {
	meta: { title: 'Plugin store', description: 'Plugins and mod ports for Calcite servers.', ports: 'Minecraft mods remade to run on Calcite servers, with the original mod and its authors named on each page.' },
	tabs: { plugins: 'Plugins', ports: 'Mod ports', label: 'Directory sections' },
	creators: { empty: 'No published creators yet', noProjects: 'No published plugins yet', title: 'Creators', project: '1 project', projects: '{n} projects', downloads: 'Downloads', website: 'Website', discord: 'Discord', x: 'X', unnamed: 'Creator', verified: 'Verified', verify: 'Verify', unverify: 'Remove verification' },
	credits: {
		publisher: 'Publisher',
		heading: 'Co-creators',
		intro: 'Only you can edit and publish.',
		login: 'GitHub username',
		invite: 'Invite',
		pending: 'Pending',
		accepted: 'Accepted',
		cancel: 'Cancel invitation',
		remove: 'Remove credit',
		inbox: 'Co-creator invitations',
		consent: 'If you accept, your profile will be public and your name on the plugin page will link to it. Only the publisher can edit and publish.',
		invitedBy: 'Invited by {name}',
		accept: 'Accept',
		decline: 'Decline',
		leave: 'Remove my credit',
		sent: 'Invitation sent.',
		saved: 'Credit updated.',
		unknown: 'Check the GitHub username and ask the creator to sign in to Studio first.',
		conflict: 'This invitation is no longer available or the creator is already listed.',
		limit: 'This plugin or creator has reached the invitation limit.',
		self: 'You are already the publisher.',
		loadError: 'Could not load co-creator credits.',
		credited: 'Your credits',
	},
	search: { label: 'Search', plugins: 'Search plugins', ports: 'Search mod ports', pluginsOf: 'Search {n} plugins', portsOf: 'Search {n} mod ports', one: '{n} match', many: '{n} matches' },
	featured: {
		plugins: 'Featured plugins',
		ports: 'Featured mod ports',
	},
	event: {
		browse: 'Browse {n} entries',
		browseOne: 'Browse 1 entry',
	},
	browse: {
		heading: 'Browse',
		loading: 'Loading…',
		results: 'Results',
		saved: 'Saved',
		filters: 'Filters',
		savedToggle: 'Saved',
		sortLabel: 'Sort by',
		sort: { trending: 'Trending', best: 'Best match', popular: 'Most downloaded', updated: 'Recently updated', name: 'Name (A-Z)' },
		layout: 'Layout',
		layouts: { list: 'List', grid: 'Grid' },
		all: 'All',
		facets: { type: 'Type', category: 'Category', tag: 'Tags', mc: 'Minecraft version', trust: 'Trust', target: 'Platform' },
		remove: 'Remove {label}: {value}',
		clear: 'Clear filters',
		projects: 'Projects',
		noPlugins: 'No plugins found',
		noPorts: 'No ports found',
		clearAll: 'Clear search and filters',
		noSavedPlugins: 'No saved plugins',
		noSavedPorts: 'No saved mod ports',
		browseAll: 'Browse all',
	},
	card: { downloads: 'Downloads', updated: 'Updated {when}', save: 'Save', saved: 'Saved', unsave: 'Remove from saved', saveNamed: 'Save {name}', more: '+{n} more', less: 'Less' },
	translation: { start: 'Translate to English', rest: 'Translate the rest', notes: 'Translate release notes', loading: 'Getting the language ready: {n}', translating: 'Translating…', partial: 'Partly translated by your browser', done: 'Translated by your browser', original: 'Show original', again: 'Show translation', failed: 'The texts couldn’t be translated.' },
	clients: { vanilla: 'Vanilla client' },
	port: { tag: 'Mod port', unofficial: 'Unofficial', confirmed: 'Confirmed official' },
	byline: 'Plugins and mod ports by {name}.',
	badges: { 'WASM Sandboxed': 'WASM Sandboxed', 'Safe Native Calx': 'Safe Native Calx', 'Trusted Native': 'Trusted Native', 'Verified CI Build': 'Verified CI Build' },
	page: {
		source: 'Source',
		download: '1 download',
		downloads: '{n} downloads',
		trailer: 'Video',
		play: 'Play video',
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
		originalBy: 'Original mod: {name} by {authors}',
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
		downloadBundle: 'Download .calcite',
		updateAll: 'Update all plugins',
		copy: 'copy',
		copied: 'copied',
		copyFailed: 'copy failed',
		copyNamed: 'Copy {cmd} command',
		older: 'Unknown command? Run /update first.',
		guide: 'Installing plugins',
		trust: 'Trust',
		means: {
			'WASM Sandboxed': 'Runs in a sandbox with limited memory and only the capabilities it declares, less any you deny.',
			'Safe Native Calx': 'Built without unsafe Calx or C code, but runs inside the server without a sandbox.',
			'Trusted Native': 'Native code that uses unsafe Calx or C libraries. It can do anything the server process can.',
			'Verified CI Build': 'The directory verified the source commit and build workflow.',
		},
		trustNative: 'Native code runs without a sandbox. With require-trusted-plugins on, this build loads only if {id} is in {setting}.',
		capabilities: 'Capabilities',
		grant: '(needs a grant with require-trusted-plugins on, unless the plugin is trusted)',
		ownerGrant: '(needs a grant with require-trusted-plugins on)',
		alwaysGrant: '(always needs an explicit grant from the server owner)',
	},
	capabilities: {
		events: 'Reacts to game events',
		commands: 'Adds commands',
		world_write: 'Changes blocks and entities',
		player_admin: 'Manages players (kicks, transfers to other servers, game mode, abilities)',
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
		sockets: 'Opens network connections to other machines',
		raw_packets: 'Reads, changes and drops the packets players send and are sent',
		auth: 'Handles player logins',
		modded_clients: 'Talks to modded clients',
		session_op: 'Grants operator access for a session',
		management_rpc: 'Handles server management requests',
		moderation: 'Reads, adds and lifts player bans',
		mine_as_player: 'Mines more blocks for a player when they mine one',
		protect_mining: 'Can stop players from mining blocks',
		action_audit: 'Reads who changes blocks and items, with the contents of containers and inventories, and can stop players from mining',
		udp_listen: 'Receives UDP messages on a network port and answers them',
		mine_from_origin: 'Keeps mining for a player who has moved away, up to 16 blocks from the first block unless you set another distance',
		mining_observer: 'Reads what players mine and what anti-xray shows them nearby',
		visibility_control: 'Makes anti-xray stricter for a player for a while',
		reserved_loot: 'Reserves unopened chests and barrels by loot table',
		whole_world: 'Reaches every player, block and entity from any call',
		data_folder: 'Reads and writes one folder in plugins, such as its old Java folder',
		hold_tick: 'Can hold the server up for up to 5 seconds at a time',
		web: 'Puts web pages from a program on this machine on the server’s address',
		live: 'Reads and changes the world, its entities and players at once, from memory of its own',
		ore_settings: 'Changes the server’s ore hiding settings for the next start',
		broadcast_filter: 'Reads and filters plugin broadcasts and their recipients',
		pause_hold: 'Keeps an empty server ticking',
		tcp_listen: 'Opens network ports of its own, for a web page or other programs to connect to',
		world_files: 'Reads the files of every world, and so every player\'s inventory, ender chest and position',
		server_log: 'Hears each line the server logs, and so what players say, the commands they run and their IP addresses',
		recovery_read: 'Reads recovery snapshots and results',
		recovery_history: 'Tracks inventory changes and player deaths',
		recovery_write: 'Requests guarded restores',
		recovery_compensate: 'Grants replacement items or experience',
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
	},
	player: {
		label: '{name} video',
		play: 'Play',
		pause: 'Pause',
		replay: 'Replay',
		mute: 'Mute',
		unmute: 'Unmute',
		seek: 'Seek',
		volume: 'Volume',
		speed: 'Playback speed',
		fullscreen: 'Fullscreen',
		exitFullscreen: 'Exit fullscreen',
		close: 'Close video',
		buffering: 'Buffering',
		unavailable: 'Video unavailable',
		resume: 'Press play to resume',
		fullscreenUnavailable: 'Fullscreen unavailable',
	},
	units: { b: '{n} B', kb: '{n} KB', mb: '{n} MB' },
	admin: {
		mediaReview: 'Media awaiting review',
		mcp: 'MCP',
		adminKeys: 'Admin keys',
		expires: 'Expires',
		verified: 'Verified creators',
		noVerified: 'No verified creators',
		unverified: 'Verification removed',
		noMedia: 'No pending media',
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
		takenDown: 'Taken down',
		takenOut: 'Taken out',
		withdrawnBy: 'Withdrawn by',
		anAdmin: 'Admin',
		reason: 'Reason',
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
		takeDown: 'Take down',
		confirmTakeDown: 'Take down and delete the bundle',
		publishedNow: '{name} v{version} published',
		revokedNow: '{name} v{version} revoked',
		takenDownNow: '{name} v{version} taken down',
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
			'project.updated': 'Owner changed or release withdrawn',
			'release.created': 'First release',
			'release.updated': 'Release updated',
			'review.requested': 'Approval required',
			'review.approved': 'Approved',
			'review.rejected': 'Rejected',
		},
		shelves: 'Shelves',
		shelfTitle: 'Title',
		find: 'Plugins and mod ports',
		findPlaceholder: 'Name, creator or ID',
		picked: 'Added',
		move: 'Move {name}',
		notListed: 'Not in the store',
		noShelves: 'No shelves',
		addShelf: 'Add shelf',
		removeShelf: 'Remove shelf',
		ranked: 'Ranked',
		remove: 'Remove {name}',
		save: 'Save',
		saved: 'Saved',
		event: 'Event',
		addEvent: 'Add event',
		removeEvent: 'Remove event',
		placement: 'Placement',
		placements: { feature: 'In place of the shelves', strip: 'Above the shelves' },
		starts: 'Starts',
		ends: 'Ends',
		art: 'Art',
		problems: {
			items: 'Add 1 to {n} plugins or mod ports',
			title: 'Give it a title',
			dates: 'Give a start, and an end on or after it',
			art: 'The art needs an https address',
		},
	},
	studio: {
		signIn: 'Sign in with GitHub',
		publishPlugin: 'Publish a plugin',
		publishFirst: 'Publish your first plugin',
		title: 'Creator studio',
		nav: 'Creator studio',
		projects: 'Projects',
		performance: 'Performance',
		profile: 'Profile',
		publishing: 'Publishing & MCP',
		statuses: { live: 'Live', review: 'In review', approved: 'Approved', rejected: 'Rejected', revoked: 'Revoked', taken_out: 'Taken out', draft: 'Draft' },
		releaseStates: { pending: 'In review', approved: 'Approved', rejected: 'Rejected', published: 'Published', revoked: 'Revoked', taken_down: 'Taken down', taken_out: 'Taken out' },
		mediaStates: { pending: 'In review', approved: 'Approved', rejected: 'Rejected' },
		all: 'All',
		filter: 'Filter by state',
		newProject: 'New project',
		noProject: 'No project with this ID',
		projectNav: '{name} pages',
		tabs: { overview: 'Overview', releases: 'Releases', media: 'Media', preview: 'Preview', listing: 'Listing' },
		bundle: 'Bundle',
		upload: 'Upload',
		uploadBundle: 'Upload bundle',
		uploaded: '{id} {version} uploaded',
		history: 'Release history',
		releases: 'Releases',
		noReleases: 'No releases',
		withdraw: 'Withdraw',
		withdrawPrompt: 'Withdraw {release} from review?',
		withdrawn: '{release} withdrawn',
		removeProject: 'Remove project',
		removePrompt: 'Remove {name}? Its draft and its releases in review go with it.',
		draftRemoved: 'A release is approved, so only the draft was removed.',
		takeOut: 'Take out of the store',
		takeOutPrompt: 'Take {what} out of the store?',
		takeOutKept: 'Servers that have it can keep using it. This can’t be undone, but you can publish a higher version later.',
		takeOutUploads: 'In review, and withdrawn too: {versions}.',
		takeOutOffered: 'The store then offers {version}.',
		takeOutNothing: 'The store then has no version of it.',
		takeOutNeeded: 'These plugins need it: {names}.',
		tookOut: '{what} is out of the store',
		tookOutLate: '{what} is taken out, but the store’s list isn’t updated yet',
		typeFromBundle: 'After changing the type or category, upload a bundle with the new plugin.toml.',
		build: 'Latest build',
		minecraft: 'Minecraft',
		none: 'None',
		storeCard: 'Store card',
		viewInStore: 'View in store',
		mediaAfterApproval: 'Media opens once a release of this ID is approved.',
		anotherOwns: 'Another creator owns this plugin.',
		icon: 'Icon',
		gallery: 'Gallery',
		iconFile: 'Icon image',
		imageFile: 'Image',
		addImages: 'Choose, drop, or paste images',
		imagesOnly: 'Use PNG or JPEG images.',
		galleryRoom: 'Gallery slots available: {n}',
		uploadProgress: 'Uploading {n} of {total}',
		alt: 'Alt text',
		mediaUploaded: 'Uploaded',
		mediaRemoved: 'Removed',
		moveUp: 'Move image {n} up',
		moveDown: 'Move image {n} down',
		banner: 'Banner',
		position: 'Position',
		trailer: 'Video',
		trailerFile: 'WebM file',
		replace: 'Replace',
		trailerProblems: {
			type: 'The video must be a WebM file',
			size: 'The video is over {n} MB',
			length: 'The video is over {n} seconds',
			frame: 'The video is larger than {w} × {h}',
		},
		fields: {
			kind: 'This is a port of a mod',
			id: 'Plugin ID',
			name: 'Name',
			category: 'Category',
			summary: 'Summary',
			tags: 'Tags',
			source: 'Source',
			homepage: 'Homepage',
			issues: 'Issues',
			license: 'License',
			calcite: 'Calcite version',
			upstream: 'Original mod',
			projectPage: 'Original project page',
			permission: 'License or permission',
			commands: 'Commands',
			trailer: 'Video',
			authors: 'Original authors',
			maintainers: 'Port maintainers',
			description: 'Description',
		},
		problems: {
			required: '{field} is required',
			format: '{field} is not valid',
			long: '{field} is over {n} characters',
			taken: '{field} is already one of your projects',
			tags: 'At most {n} tags',
			commands: 'At most {n} commands',
			link: '{field} must be an https:// link to a page, with no ? or #',
			license: '{field} must be an SPDX expression, such as MIT or Apache-2.0 OR MIT',
			hidden: '{field} has a hidden character, such as the one in some emoji',
		},
		chooseCategory: 'Choose category',
		translations: 'Translations',
		tagsPlaceholder: 'Up to {n}, comma separated',
		description: 'Description',
		createDraft: 'Create draft',
		saveDraft: 'Save draft',
		draftSaved: 'Draft saved',
		releaseNotes: 'Release notes',
		gitTag: 'Git tag',
		unsaved: 'Unsaved changes',
		undo: 'Undo',
		revert: 'Revert',
		discardPrompt: 'Discard unsaved changes?',
		keepEditing: 'Keep editing',
		discard: 'Discard',
		downloadFile: 'Download {file}',
		profileFields: { name: 'Display name', bio: 'Bio', website: 'Website', discord: 'Discord', x: 'X' },
		saveProfile: 'Save profile',
		profileSaved: 'Profile saved',
		analytics: {
			project: 'Project',
			allProjects: 'All projects',
			period: 'Period',
			days: '{n} days',
			compare: 'Compare with the period before',
			export: 'Export CSV',
			metric: 'Metric',
			metrics: { downloads: 'Downloads', views: 'Page views', saves: 'Saves', conversion: 'Conversion', uploads: 'Uploads', approvals: 'Approvals', releases: 'Releases published' },
			points: '{n} pp',
			traffic: 'Traffic sources',
			sources: { search: 'Search', browse: 'Browse', featured: 'Featured', direct: 'Direct links' },
			change: '{n}%',
			chart: '{metric}, last {n} days',
			thisPeriod: 'This period',
			lastPeriod: 'Period before',
			events: 'Published releases',
			noEvents: 'None in this period',
			date: 'Date',
		},
		publishingTab: {
			connection: 'Connection',
			endpoint: 'MCP endpoint',
			agent: 'stdio agent',
			keys: 'Creator keys',
			newKey: 'New key',
			noKeys: 'No keys',
			token: 'Token, shown once',
			created: 'Created',
			revoke: 'Revoke',
			confirmRevoke: 'Revoke key',
			keyIssued: 'Key created',
			revealKey: 'Reveal',
			hideKey: 'Hide',
			keyRevoked: 'Key revoked',
			tools: 'Tools',
			required: 'Required arguments',
			stdioOnly: 'stdio only',
			history: 'Recent uploads',
		},
	},
};

/** A template with its {names} filled in. */
export function fill(template: string, values: Record<string, string | number>): string {
	return template.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all));
}
