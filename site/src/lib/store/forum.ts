import type { ForumDict } from '@/lib/i18n/forum';
import { ApiError, type Account } from './admin';
import { FORUM_BASE } from './config';

export const KINDS = ['question', 'suggestion', 'discussion', 'comment'] as const;
export const AREAS = ['general', 'guide', 'release'] as const;
export type Kind = typeof KINDS[number];
export type Area = typeof AREAS[number];
export type Plugin = { id: string; name: string };

export interface Post {
	id: number;
	author: Account & { login: string };
	developer: boolean;
	body: string;
	created_at: number;
	edited_at: number | null;
	hidden?: boolean;
	reported?: boolean;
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
}

export type Listing = { threads: Thread[]; next: string | null };
export type Conversation = { thread: Thread; replies: Post[]; next: string | null };
export type Filter = 'solved' | 'unanswered' | 'mine' | 'following' | 'reported' | 'hidden';
export type Filters = { q: string; plugin: string; area: Area | ''; version: string; kind: Kind | ''; filter: Filter | '' };

export function filtersFrom(query: Pick<URLSearchParams, 'get'>, plugins: Plugin[]): Filters {
	const plugin = plugins.find((p) => p.id === query.get('plugin'))?.id ?? '';
	return {
		q: [...(query.get('q') ?? '')].slice(0, 200).join(''),
		plugin,
		area: plugin ? '' : AREAS.find((a) => a === query.get('area')) ?? '',
		version: plugin ? (query.get('version') ?? '').slice(0, 128) : '',
		kind: KINDS.find((k) => k === query.get('kind')) ?? '',
		filter: (['solved', 'unanswered', 'mine', 'following', 'reported', 'hidden'] as const).find((f) => f === query.get('filter')) ?? '',
	};
}

export function queryFor(filters: Partial<Filters>) {
	const q = new URLSearchParams();
	for (const [key, value] of Object.entries(filters)) if (value.trim()) q.set(key, value.trim());
	return q.size ? '?' + q : '';
}

export const threadPath = (id: number) => FORUM_BASE + '/' + id;
export const postPath = (thread: number, id: number) => threadPath(thread) + (thread === id ? '' : '?post=' + id + '#post-' + id);

export function forumError(d: ForumDict, error: unknown, reading = false) {
	if (error instanceof ApiError) {
		switch (error.status) {
			case 400:
			case 413: return d.invalid;
			case 401: return d.expired;
			case 403: return d.forbidden;
			case 404: return d.missing;
			case 409: return d.changed;
			case 429: return d.tooFast;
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

export function validPost(title: string, body: string, needsTitle: boolean) {
	return (!needsTitle || (!!title.trim() && [...title.trim()].length <= 110)) &&
		!!body.trim() && [...body].length <= 4000;
}
