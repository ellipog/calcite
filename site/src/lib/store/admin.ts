// The directory service's admin API as the store's admin pages call it: the shapes it sends and
// takes, one fetch helper for every call, and the pure checks the pages run before a write.
// Everything a publisher or the server wrote stays text: the pages never render it as HTML.

import { INTL_LOCALE, type Locale } from '@/lib/i18n/config';
import type { ForumDict } from '@/lib/i18n/forum-en';
import { fill, type StoreDict } from '@/lib/i18n/store-en';
import { readListings, readPublisher, type Get } from './api';
import { catalogueOf, type Project } from './catalogue';
import { creatorsOf, displayName, sameAccount } from './creators';
import type { Entry } from './directory';
import { DIRECTORY_LOCALES, isDay, type FeaturedTitle, type Shelf, type StoreEvent, type Translations } from './listing';
import { httpsUrl } from './safe';
import { normalize } from './search';

export type Account = { provider: 'github'; account_id: string };
export type Named = Account & { login?: string; verified?: boolean };

export interface Session {
	account: Account;
	/** The GitHub login the account last signed in with, when the directory has one. */
	login?: string | null;
	form_token: string;
	admin: boolean;
	verified?: boolean;
	expires: number;
}

export interface CiSource {
	repository_id: number;
	repository_owner_id: number;
	commit: string;
	workflow_ref: string;
	run_id: number;
	verified_build: boolean;
	workflow_commit: string;
	event_name: string;
	ref_type: string;
	ref_protected: boolean;
}

export type ReviewState = 'pending' | 'approved' | 'rejected';
export type Route = 'manual' | 'byo_ci' | 'verified_ci';

/** One staged release, pending or decided. */
export interface ReleaseDetails {
	id: string;
	version: string;
	sha256: string;
	state: ReviewState;
	size: number;
	route: Route;
	ci: CiSource | null;
	/** The draft index entry, unsigned until approval. */
	entry: Omit<Entry, 'signature'>;
	translations?: Translations;
	notes: string[];
	publisher: Named;
	staged_at: number;
	decided_by: Named | null;
	decided_at: number | null;
	feedback: string | null;
	official: boolean;
	published_at: number | null;
	/** When it was withdrawn, by a revoke or a takedown, by whom, and why. */
	revoked_at: number | null;
	/** The release notes and Git tag its publisher sent with it, or null. */
	release_notes: string | null;
	tag: string | null;
	revoked_by: Named | null;
	revoked_reason: string | null;
	/** Whether it was taken down, which also deleted its bundle. */
	taken_down: boolean;
	/** Whether its owner took it out of the store, rather than an admin. */
	by_creator: boolean;
}

/** The longest reason the directory keeps with a revoke or takedown, in bytes. */
export const REASON_MAX = 1000;

const PRESELECTED = ['project.created', 'project.updated', 'release.created', 'release.updated', 'review.requested'] as const;
export const EVENT_TYPES = [...PRESELECTED, 'review.approved', 'review.rejected', 'forum.reported'] as const;
type WebhookEventType = (typeof EVENT_TYPES)[number];
/** The store dictionary supplies these labels. The forum supplies its own. */
export type EventType = Exclude<WebhookEventType, 'forum.reported'>;

/** New destinations receive review decisions and forum reports only by explicit choice. */
export const DEFAULT_EVENTS: readonly WebhookEventType[] = PRESELECTED;

export interface Hook {
	id: number;
	name: string;
	url: string;
	events: string[];
	paused: boolean;
	created_at: number;
}

export interface Delivery {
	hook: number;
	hook_name: string;
	event: string;
	type: string;
	attempts: number;
	status: number | null;
	due: number | null;
	last_at: number | null;
	retry: boolean;
}

export interface DirectoryEvent {
	id: string;
	type: string;
	created: number;
	data: { plugin: string; version?: string; sha256?: string; publisher?: string; owner?: string; change?: string; thread?: number; post?: number; count?: number };
}

export interface Webhooks {
	hooks: Hook[];
	deliveries: Delivery[];
	events: DirectoryEvent[];
}

/** A refusal from the service, with its message in the reader's language when it gave one. A
 *  refused draft or profile also gives the field at fault, by its name in the API, and why in
 *  English. */
export class ApiError extends Error {
	constructor(
		readonly status: number,
		readonly code: string,
		message: string,
		readonly field = '',
		readonly reason = '',
		readonly retryAt?: Date,
	) {
		super(message);
	}
}

const API = '/api/v1';
export const SIGN_IN = `${API}/sign-in`;
export const signInTo = (returnTo: string) => `${SIGN_IN}?return_to=${encodeURIComponent(returnTo)}`;

/** Call the API. Writes carry the session's form token, and a Blob body goes as the file's bytes
 *  rather than JSON. A non-2xx answer throws ApiError; a network failure throws the fetch's
 *  TypeError. */
export async function api<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, token?: string, body?: unknown): Promise<T> {
	const headers: Record<string, string> = {};
	if (typeof document !== 'undefined' && document.documentElement.lang) headers['Accept-Language'] = document.documentElement.lang;
	const file = body instanceof Blob;
	if (method !== 'GET') {
		headers['Content-Type'] = file ? 'application/octet-stream' : 'application/json';
		if (token) headers['X-Form-Token'] = token;
	}
	const res = await fetch(`${API}${path}`, {
		method,
		credentials: 'same-origin',
		headers,
		body: method === 'GET' ? undefined : file ? body : JSON.stringify(body ?? {}),
	});
	const value: unknown = await res.json().catch(() => null);
	if (!res.ok) {
		const e = (value ?? {}) as Record<string, unknown>;
		const text = (key: string) => (typeof e[key] === 'string' ? e[key] : '');
		const delay = res.status === 429 ? Number(res.headers.get('Retry-After')) : 0;
		const retryAt = Number.isInteger(delay) && delay > 0 && delay <= 86400 ? new Date(Date.now() + delay * 1000) : undefined;
		throw new ApiError(res.status, text('error'), text('message'), text('field'), text('reason'), retryAt);
	}
	return value as T;
}

async function readSession(): Promise<Session | null> {
	try {
		return await api<Session>('GET', '/session');
	} catch (e) {
		if (e instanceof ApiError) return null;
		throw e;
	}
}

let sessionRequest: Promise<Session | null> | undefined;

/** The signed-in session, or null when signed out (any answer but 200). */
export function session(): Promise<Session | null> {
	return (sessionRequest ??= readSession().finally(() => { sessionRequest = undefined; }));
}

/** Every pending release, following the pages to the end. */
export async function pending(): Promise<ReleaseDetails[]> {
	const out: ReleaseDetails[] = [];
	let after: string | null = '';
	for (let page = 0; after !== null && page < 100; page++) {
		const q: string = after ? `?after=${encodeURIComponent(after)}&limit=100` : '?limit=100';
		const r: { pending: ReleaseDetails[]; next: string | null } = await api('GET', `/admin/pending${q}`);
		out.push(...r.pending);
		after = r.next;
	}
	return out;
}

export const decisions = () => api<{ decided: ReleaseDetails[] }>('GET', '/admin/decisions').then((r) => r.decided);

export interface PendingMedia {
	id: string;
	sha256: string;
	kind: 'icon' | 'gallery' | 'trailer';
	alt: string;
	width: number;
	height: number;
	/** How wide it is in pixels of its own when it's pixel art. */
	pixels?: number | null;
	url: string | null;
}

export async function pendingMedia(): Promise<PendingMedia[]> {
	const out: PendingMedia[] = [];
	let after: string | null = '';
	for (let page = 0; after !== null && page < 100; page++) {
		const q = after ? `?after=${encodeURIComponent(after)}&limit=100` : '?limit=100';
		const r: { pending: PendingMedia[]; next: string | null } = await api('GET', `/admin/media${q}`);
		out.push(...r.pending);
		after = r.next;
	}
	return out;
}

export const decideMedia = (token: string, media: PendingMedia, decision: 'approve' | 'reject', reason?: string) =>
	api<{ changed: true }>('POST', `/admin/media/${encodeURIComponent(media.sha256)}`, token, { id: media.id, decision, reason });

/** Decides on `r` as it's shown: refused when it was withdrawn and sent again meanwhile, perhaps by another account. */
export const decide = (token: string, r: Pick<ReleaseDetails, 'sha256' | 'publisher' | 'staged_at'>, body: { decision: 'approve' | 'reject'; official?: boolean; feedback?: string }) =>
	api<{ changed: true }>('POST', `/admin/reviews/${encodeURIComponent(r.sha256)}`, token, {
		...body,
		publisher: { provider: r.publisher.provider, account_id: r.publisher.account_id },
		staged_at: r.staged_at,
	});
export const publish = (token: string, sha256: string) => api<{ changed: true }>('POST', `/admin/publish/${encodeURIComponent(sha256)}`, token);
export const revoke = (token: string, sha256: string, reason?: string) =>
	api<{ changed: true }>('POST', `/admin/revoke/${encodeURIComponent(sha256)}`, token, reason ? { reason } : {});
export const takeDown = (token: string, sha256: string, reason: string) =>
	api<{ changed: true }>('POST', `/admin/takedown/${encodeURIComponent(sha256)}`, token, { reason });

/** What's featured. `set_at` is when it was set last, which a save gives back: it's refused when
 *  somebody has set it since. */
export interface Featuring {
	shelves: Shelf[];
	event: StoreEvent | null;
	set_at: number | null;
}

export const featured = () => api<Featuring>('GET', '/admin/featured');

/** The title and the translations that say something. */
function saidTitle(t: FeaturedTitle): FeaturedTitle {
	const title: FeaturedTitle = { en: t.en.trim() };
	for (const l of DIRECTORY_LOCALES) {
		const text = t[l]?.trim();
		if (text) title[l] = text;
	}
	return title;
}

/** Saves what's featured, for when it was set. */
export const saveFeatured = (token: string, { shelves, event, set_at }: Featuring) =>
	api<{ set_at: number }>('PUT', '/admin/featured', token, {
		shelves: shelves.map((s) => ({ ...s, title: saidTitle(s.title) })),
		event: event && { ...event, title: saidTitle(event.title) },
		set_at,
	}).then((r) => r.set_at);

export const webhooks = () => api<Webhooks>('GET', '/admin/webhooks');
export const addHook = (token: string, body: { name: string; url: string; events: string[] }) =>
	api<{ hook: Hook; secret: string }>('POST', '/admin/webhooks', token, body);
export const hookAction = (token: string, id: number, action: 'pause' | 'resume') => api<{ changed: true }>('POST', `/admin/webhooks/${id}/${action}`, token);
export const deleteHook = (token: string, id: number) => api<{ changed: true }>('DELETE', `/admin/webhooks/${id}`, token);
export const rotateHook = (token: string, id: number) => api<{ secret: string }>('POST', `/admin/webhooks/${id}/rotate`, token);
export const retryDelivery = (token: string, id: number, event: string) => api<{ changed: true }>('POST', `/admin/webhooks/${id}/retry`, token, { event });

/** An event type's label, or the type itself when the dictionary doesn't know it. */
export function eventLabel({ d, forum }: { d: StoreDict; forum: ForumDict }, type: string): string {
	if (type === 'forum.reported') return forum.forumReported;
	const labels = d.admin.types;
	return Object.hasOwn(labels, type) ? labels[type as keyof typeof labels] : type;
}

/** What a delivery's status shows: a failed connection, the HTTP status, or queued. */
export function deliveryStatus(status: number | null, text: { failed: string; queued: string }): string {
	if (status === null) return text.queued;
	return status === 0 ? text.failed : String(status);
}

/** Show store events in Oslo time for Norwegian Bokmål and UTC for other locales. */
export function formatTimestamp(intl: string, seconds: number): string {
	const oslo = intl === INTL_LOCALE.nb;
	const stamp = new Intl.DateTimeFormat(intl, {
		day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
		timeZone: oslo ? 'Europe/Oslo' : 'UTC',
		timeZoneName: oslo ? 'short' : undefined,
	}).format(seconds * 1000);
	if (oslo) return stamp;
	// ICU versions disagree on the en-US separator (" at " or ", "). Keep the compact timestamp stable.
	return `${intl === 'en-US' ? stamp.replace(' at ', ', ') : stamp} UTC`;
}

export const SHELVES_MAX = 12;
export const SHELF_ITEMS_MAX = 24;
export const SHELF_TITLE_MAX = 80;

/** What's wrong with a shelf or the event, a line for each part of it: `whole` is what the service
 *  said about it. */
export type Faults = Partial<Record<'whole' | 'title' | 'dates' | 'art' | 'items', string>>;

const faultsOf = (d: StoreDict, title: FeaturedTitle, items: string[]): Faults => ({
	...(title.en.trim() ? {} : { title: d.admin.problems.title }),
	...(items.length < 1 || items.length > SHELF_ITEMS_MAX ? { items: fill(d.admin.problems.items, { n: SHELF_ITEMS_MAX }) } : {}),
});
const orNull = (f: Faults) => (Object.keys(f).length ? f : null);

/** What's wrong with a shelf against the service's limits, or null. */
export const shelfFaults = (d: StoreDict, s: Shelf): Faults | null => orNull(faultsOf(d, s.title, s.items));

/** What's wrong with the event against the service's limits, or null. */
export function eventFaults(d: StoreDict, e: StoreEvent): Faults | null {
	return orNull({
		...faultsOf(d, e.title, e.entries),
		...(!isDay(e.starts) || !isDay(e.ends) || e.ends < e.starts ? { dates: d.admin.problems.dates } : {}),
		...(e.art !== null && !httpsUrl(e.art) ? { art: d.admin.problems.art } : {}),
	});
}

/** Where in what was saved a refusal's `field` is: the shelf's place, the event, or null. */
export function placeOf(field: string): number | 'event' | null {
	const shelf = /^shelves\.(\d+)$/.exec(field);
	return shelf ? Number(shelf[1]) : field === 'event' ? 'event' : null;
}

/** The entry at `from` moved to be the one at `to`. */
export function moveTo<T>(list: readonly T[], from: number, to: number): T[] {
	const out = [...list];
	out.splice(to, 0, ...out.splice(from, 1));
	return out;
}

/** A listed plugin or mod port to feature, and the text a search looks in. */
export interface Pickable {
	project: Project;
	creator: string;
	text: string;
}

const publicly: Get = (path) => api('GET', path);

/** Everything the store lists, by name, with who made it. */
export async function listed(d: StoreDict, locale: Locale): Promise<Pickable[]> {
	const projects = catalogueOf((await readListings(publicly)).listings, locale);
	const accounts = creatorsOf(projects).map((c) => c.account);
	const publishers = await Promise.all(accounts.map((a) => readPublisher(publicly, a).catch(() => null)));
	return projects
		.map((project) => {
			const { entry } = project.releases[0];
			const by = publishers[accounts.findIndex((a) => sameAccount(a, project.listing.publisher))];
			const { name, login } = { ...entry.creator, ...(by?.login ? { login: by.login } : {}) };
			const creator = by ? displayName(d, by) : name || login || d.creators.unnamed;
			return { project, creator, text: normalize([project.name, entry.name, project.id, by || name || login ? creator : '', login ?? '', ...(entry.port?.authors ?? [])].join(' ')) };
		})
		.sort((a, b) => a.project.name.localeCompare(b.project.name, locale));
}

const FOUND_MAX = 50;

/** What a search for `query` finds: every word in a name, a creator or an ID, with those whose
 *  name or ID starts with it first, then the most downloaded. Nothing typed finds everything. */
export function findListed(all: Pickable[], query: string): Pickable[] {
	const q = normalize(query);
	const words = q.split(' ');
	const starts = ({ project: p }: Pickable) => (q && [p.name, p.id].some((n) => normalize(n).startsWith(q)) ? 1 : 0);
	return all
		.filter((p) => words.every((w) => p.text.includes(w)))
		.sort((a, b) => starts(b) - starts(a) || b.project.downloads - a.project.downloads)
		.slice(0, FOUND_MAX);
}

/** One of the signed-in admin's MCP keys. The token itself is only in the answer that issued it. */
export interface AdminKey {
	id: string;
	created: number;
	expires: number;
}

/** The most admin keys an account can hold. Each lasts 30 days. */
export const ADMIN_KEYS_MAX = 3;

export const adminKeys = () => api<{ keys: AdminKey[] }>('GET', '/admin/mcp-keys').then((r) => r.keys);
export const issueAdminKey = (token: string) => api<{ key: AdminKey; token: string }>('POST', '/admin/mcp-keys', token);
export const revokeAdminKey = (token: string, id: string) => api<null>('DELETE', `/admin/mcp-keys/${encodeURIComponent(id)}`, token);

/** The admin MCP tools and the arguments each requires. */
export const ADMIN_MCP_TOOLS: readonly { name: string; required: readonly string[] }[] = [
	{ name: 'list_pending', required: [] },
	{ name: 'list_decisions', required: [] },
	{ name: 'get_upload', required: ['sha256'] },
	{ name: 'get_plugin', required: ['project'] },
	{ name: 'get_creator', required: ['account | login'] },
	{ name: 'approve_release', required: ['sha256', 'account', 'staged_at'] },
	{ name: 'reject_release', required: ['sha256', 'account', 'staged_at'] },
	{ name: 'publish_release', required: ['sha256'] },
	{ name: 'revoke_release', required: ['sha256'] },
	{ name: 'take_down_release', required: ['sha256', 'reason'] },
	{ name: 'force_handover', required: ['project', 'from_account', 'to_account', 'reason'] },
	{ name: 'list_pending_media', required: [] },
	{ name: 'approve_media', required: ['project', 'sha256'] },
	{ name: 'reject_media', required: ['project', 'sha256', 'reason'] },
	{ name: 'take_down_media', required: ['sha256', 'reason'] },
	{ name: 'list_verified', required: [] },
	{ name: 'verify_creator', required: ['account | login'] },
	{ name: 'unverify_creator', required: ['account | login'] },
	{ name: 'find_plugins', required: ['query'] },
	{ name: 'get_featured', required: [] },
	{ name: 'set_featured', required: ['shelves', 'set_at'] },
	{ name: 'list_webhooks', required: [] },
	{ name: 'add_webhook', required: ['name', 'url', 'events'] },
	{ name: 'delete_webhook', required: ['webhook'] },
	{ name: 'pause_webhook', required: ['webhook'] },
	{ name: 'resume_webhook', required: ['webhook'] },
	{ name: 'rotate_webhook_secret', required: ['webhook'] },
	{ name: 'retry_webhook_delivery', required: ['webhook', 'event'] },
];

/** A creator whose releases and media skip review. */
export interface VerifiedCreator {
	account: Account;
	login: string | null;
	verified_by: Account;
	verified_at: number;
}

export const verifiedCreators = () => api<{ verified: VerifiedCreator[] }>('GET', '/admin/verified').then((r) => r.verified);
export const setVerified = (token: string, a: { provider: string; account_id: string }, verified: boolean) =>
	api<{ verified: boolean; changed: boolean }>(verified ? 'PUT' : 'DELETE', `/admin/verified/${encodeURIComponent(a.provider)}/${encodeURIComponent(a.account_id)}`, token);
