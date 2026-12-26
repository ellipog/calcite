// The directory service's admin API as the store's admin pages call it: the shapes it sends and
// takes, one fetch helper for every call, and the pure checks the pages run before a write.
// Everything a publisher or the server wrote stays text: the pages never render it as HTML.

import { INTL_LOCALE, LOCALE_LABELS, LOCALES } from '@/lib/i18n/config';
import { fill, type StoreDict } from '@/lib/i18n/store-en';
import type { Entry } from './directory';
import { isDay, optionalTitle, type Shelf, type StoreEvent, type Translations } from './listing';
import { httpsUrl } from './safe';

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

export const EVENT_TYPES = ['project.created', 'project.updated', 'release.created', 'release.updated', 'review.requested', 'review.approved', 'review.rejected'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

/** The events a new webhook starts with: all but the review decisions. */
export const DEFAULT_EVENTS: readonly EventType[] = EVENT_TYPES.filter((t) => t !== 'review.approved' && t !== 'review.rejected');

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
	data: { plugin: string; version?: string; sha256?: string; publisher?: string; owner?: string; change?: string };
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
		throw new ApiError(res.status, text('error'), text('message'), text('field'), text('reason'));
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

export const featured = () => api<{ shelves: Shelf[]; event?: StoreEvent | null }>('GET', '/featured').then((r) => ({ shelves: r.shelves, event: r.event ?? null }));
export const saveFeatured = (token: string, shelves: Shelf[], event: StoreEvent | null) => api<{ changed: true }>('PUT', '/admin/featured', token, { shelves, event });

export const webhooks = () => api<Webhooks>('GET', '/admin/webhooks');
export const addHook = (token: string, body: { name: string; url: string; events: string[] }) =>
	api<{ hook: Hook; secret: string }>('POST', '/admin/webhooks', token, body);
export const hookAction = (token: string, id: number, action: 'pause' | 'resume') => api<{ changed: true }>('POST', `/admin/webhooks/${id}/${action}`, token);
export const deleteHook = (token: string, id: number) => api<{ changed: true }>('DELETE', `/admin/webhooks/${id}`, token);
export const rotateHook = (token: string, id: number) => api<{ secret: string }>('POST', `/admin/webhooks/${id}/rotate`, token);
export const retryDelivery = (token: string, id: number, event: string) => api<{ changed: true }>('POST', `/admin/webhooks/${id}/retry`, token, { event });

/** An event type's label, or the type itself when the dictionary doesn't know it. */
export function eventLabel(labels: Record<EventType, string>, type: string): string {
	return (EVENT_TYPES as readonly string[]).includes(type) ? labels[type as EventType] : type;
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
export const SHELF_ID = /^[a-z][a-z0-9-]*$/;
export const SHELF_ID_BYTES = 40;
export const SHELF_TITLE_MAX = 80;

export type ShelfProblem =
	| { kind: 'shelves'; max: number }
	| { kind: 'items'; shelf: number; max: number }
	| { kind: 'id'; shelf: number }
	| { kind: 'duplicateId'; shelf: number; id: string }
	| { kind: 'title'; shelf: number; locale: (typeof LOCALES)[number] }
	| { kind: 'duplicateItem'; shelf: number; item: string };

/** What's wrong with the shelves against the service's limits, by shelf index, or nothing. */
export function shelfProblems(shelves: Shelf[]): ShelfProblem[] {
	const out: ShelfProblem[] = [];
	if (shelves.length > SHELVES_MAX) out.push({ kind: 'shelves', max: SHELVES_MAX });
	const ids = new Set<string>();
	shelves.forEach((s, shelf) => {
		if (!SHELF_ID.test(s.id) || new TextEncoder().encode(s.id).length > SHELF_ID_BYTES) out.push({ kind: 'id', shelf });
		else if (ids.has(s.id)) out.push({ kind: 'duplicateId', shelf, id: s.id });
		ids.add(s.id);
		for (const locale of LOCALES) {
			if (optionalTitle(locale) && s.title[locale] === undefined) continue;
			const n = [...(s.title[locale] ?? '')].length;
			if (n < 1 || n > SHELF_TITLE_MAX) out.push({ kind: 'title', shelf, locale });
		}
		if (s.items.length < 1 || s.items.length > SHELF_ITEMS_MAX) out.push({ kind: 'items', shelf, max: SHELF_ITEMS_MAX });
		const seen = new Set<string>();
		for (const item of s.items) {
			if (seen.has(item)) out.push({ kind: 'duplicateItem', shelf, item });
			seen.add(item);
		}
	});
	return out;
}

export type EventProblem =
	| { kind: 'title'; locale: (typeof LOCALES)[number] }
	| { kind: 'dates' }
	| { kind: 'art' }
	| { kind: 'items'; max: number }
	| { kind: 'duplicateItem'; item: string };

/** What's wrong with the event against the service's limits, or nothing. */
export function eventProblems(e: StoreEvent): EventProblem[] {
	const out: EventProblem[] = [];
	for (const locale of LOCALES) {
		if (optionalTitle(locale) && e.title[locale] === undefined) continue;
		const n = [...(e.title[locale] ?? '')].length;
		if (n < 1 || n > SHELF_TITLE_MAX) out.push({ kind: 'title', locale });
	}
	if (!isDay(e.starts) || !isDay(e.ends) || e.ends < e.starts) out.push({ kind: 'dates' });
	if (e.art !== null && !httpsUrl(e.art)) out.push({ kind: 'art' });
	if (e.entries.length < 1 || e.entries.length > SHELF_ITEMS_MAX) out.push({ kind: 'items', max: SHELF_ITEMS_MAX });
	const seen = new Set<string>();
	for (const item of e.entries) {
		if (seen.has(item)) out.push({ kind: 'duplicateItem', item });
		seen.add(item);
	}
	return out;
}

/** Each event problem as a line. */
export function eventLines(d: StoreDict, problems: EventProblem[]): string[] {
	const p = d.admin.problems;
	const shelf = d.admin.event;
	return problems.map((x) => {
		switch (x.kind) {
			case 'title':
				return fill(p.title, { shelf, language: LOCALE_LABELS[x.locale].native, n: SHELF_TITLE_MAX });
			case 'dates':
				return fill(p.dates, { shelf });
			case 'art':
				return fill(p.art, { shelf });
			case 'items':
				return fill(p.items, { shelf, n: x.max });
			case 'duplicateItem':
				return fill(p.duplicateItem, { shelf, item: x.item });
		}
	});
}

/** Move the entry at `from` by `by` places, or return the list unchanged past either end. */
export function move<T>(list: readonly T[], from: number, by: number): T[] {
	const to = from + by;
	if (from < 0 || from >= list.length || to < 0 || to >= list.length) return [...list];
	const out = [...list];
	const [x] = out.splice(from, 1);
	out.splice(to, 0, x);
	return out;
}

/** Each problem as a line naming its shelf by ID, or by its place when it has none. */
export function problemLines(d: StoreDict, shelves: Shelf[], problems: ShelfProblem[]): string[] {
	const p = d.admin.problems;
	const name = (i: number) => shelves[i].id || fill(d.admin.shelfN, { n: i + 1 });
	return problems.map((x) => {
		switch (x.kind) {
			case 'shelves':
				return fill(p.shelves, { n: x.max });
			case 'items':
				return fill(p.items, { shelf: name(x.shelf), n: x.max });
			case 'id':
				return fill(p.id, { shelf: name(x.shelf), n: SHELF_ID_BYTES });
			case 'duplicateId':
				return fill(p.duplicateId, { id: x.id });
			case 'title':
				return fill(p.title, { shelf: name(x.shelf), language: LOCALE_LABELS[x.locale].native, n: SHELF_TITLE_MAX });
			case 'duplicateItem':
				return fill(p.duplicateItem, { shelf: name(x.shelf), item: x.item });
		}
	});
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
	{ name: 'approve_release', required: ['sha256', 'account', 'staged_at'] },
	{ name: 'reject_release', required: ['sha256', 'account', 'staged_at'] },
	{ name: 'publish_release', required: ['sha256'] },
	{ name: 'revoke_release', required: ['sha256'] },
	{ name: 'take_down_release', required: ['sha256', 'reason'] },
	{ name: 'list_pending_media', required: [] },
	{ name: 'approve_media', required: ['project', 'sha256'] },
	{ name: 'reject_media', required: ['project', 'sha256', 'reason'] },
	{ name: 'take_down_media', required: ['sha256', 'reason'] },
	{ name: 'list_verified', required: [] },
	{ name: 'verify_creator', required: ['account'] },
	{ name: 'unverify_creator', required: ['account'] },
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
