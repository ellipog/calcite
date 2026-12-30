import type { ForumDict } from '@/lib/i18n/forum';
import { ApiError, type Account } from './admin';
import { FORUM_BASE } from './config';

export const KINDS = ['question', 'suggestion', 'discussion', 'comment'] as const;
export const AREAS = ['general', 'guide', 'release'] as const;
export type Kind = typeof KINDS[number];
export type Area = typeof AREAS[number];
export type Plugin = { id: string; name: string };
export type Report = { at: number; reason: string; title: string; body: string };

export interface Post {
	id: number;
	author: Account & { login: string };
	developer: boolean;
	body: string;
	created_at: number;
	edited_at: number | null;
	deleted?: boolean;
	blocked?: boolean;
	protected?: boolean;
	hidden?: boolean;
	reported?: boolean;
	report_count?: number;
	reports?: Report[];
}

export interface Thread extends Post {
	title: string;
	kind: Kind;
	plugin: string;
	version: string;
	area: Area | '';
	updated_at: number;
	replies: number;
	solution: number | null;
	votes: number;
	voted: boolean;
	following: boolean;
	locked?: boolean;
	archived?: boolean;
	moderation_post?: number;
}

interface Page {
	next: string | null;
	viewer_blocked?: boolean;
}

export type Listing = Page & { threads: Thread[]; blocked_accounts?: Post['author'][] };
export type Conversation = Page & { thread: Thread; replies: Post[] };
const FILTERS = ['solved', 'unanswered', 'mine', 'following', 'reported', 'hidden', 'blocked'] as const;
export type Filter = typeof FILTERS[number];
export type Filters = { q: string; plugin: string; area: Area | ''; version: string; kind: Kind | ''; filter: Filter | '' };

export function filtersFrom(query: Pick<URLSearchParams, 'get'>, plugins: Plugin[]): Filters {
	const plugin = plugins.find((p) => p.id === query.get('plugin'))?.id ?? '';
	return {
		q: [...(query.get('q') ?? '')].slice(0, 200).join(''),
		plugin,
		area: plugin ? '' : AREAS.find((a) => a === query.get('area')) ?? '',
		version: plugin ? (query.get('version') ?? '').slice(0, 128) : '',
		kind: KINDS.find((k) => k === query.get('kind')) ?? '',
		filter: FILTERS.find((f) => f === query.get('filter')) ?? '',
	};
}

export function queryFor(filters: Partial<Filters>) {
	const q = new URLSearchParams();
	for (const [key, value] of Object.entries(filters)) if (value.trim()) q.set(key, value.trim());
	return q.size ? '?' + q : '';
}

export const threadPath = (id: number) => FORUM_BASE + '/' + id;
export const postPath = (thread: number, id: number) => threadPath(thread) + (thread === id ? '' : '?post=' + id + '#post-' + id);

export function forumError(d: ForumDict, error: unknown, reading = false, intl?: string) {
	if (error instanceof ApiError) {
		if (error.code === 'forum_read_only') return d.readOnly;
		switch (error.status) {
			case 400:
			case 413: return d.invalid;
			case 401: return d.expired;
			case 403: return d.forbidden;
			case 404: return d.missing;
			case 409: return d.changed;
			case 429: {
				const message = error.code === 'forum_full' ? d.forumFull : d.tooFast;
				return error.retryAt ? message + ' ' + error.retryAt.toLocaleString(intl, { dateStyle: 'short', timeStyle: 'medium' }) : message;
			}
		}
	}
	return reading ? d.unavailable : d.failed;
}

/** A moving thread can land on a second page during a request. Keep a single copy. */
export function appendPage<T extends { id: number }>(before: T[], incoming: T[]) {
	const byId = new Map(before.map((item) => [item.id, item]));
	for (const item of incoming) byId.set(item.id, item);
	return [...byId.values()];
}

/** Count blank lines even at the edges so whitespace padding cannot fill a page. */
export function validLines(body: string) {
	const lines = body.split(/\r\n?|\n/);
	if (lines.length > 100) return false;
	let empty = 0;
	for (const line of lines) {
		empty = line.trim() ? 0 : empty + 1;
		if (empty > 2) return false;
	}
	return true;
}

export function validPost(title: string, body: string, needsTitle: boolean) {
	return (!needsTitle || (!!title.trim() && [...title.trim()].length <= 110)) &&
		!!body.trim() && [...body].length <= 4000 && validLines(body);
}

/** Even entries are prose, odd entries are code. Discard the fence's own newline only. */
export function postParts(body: string) {
	const parts = body.split('```');
	if (parts.length % 2 === 0) {
		const tail = parts.pop();
		parts[parts.length - 1] += '```' + tail;
	}
	for (let i = 1; i < parts.length; i += 2) {
		parts[i] = parts[i].replace(/^\r?\n/, '').replace(/\r?\n$/, '');
	}
	return parts;
}

export const previewText = (body: string) => postParts(body).join(' ').replace(/\s+/g, ' ').trim();

export function threadTitle(thread: Thread, d: ForumDict) {
	if (thread.deleted) return d.deleted;
	if (thread.title) return thread.title;
	const text = [...previewText(thread.body)];
	return text.length > 80 ? text.slice(0, 79).join('') + '…' : text.join('') || d.comment;
}
