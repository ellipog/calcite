// A publisher's public page (CAL-1930): what the directory's /api/v1/publishers/<provider>/<account>
// sends, the publisher's projects from the catalogue, and their avatar from GitHub.
// The profile is publisher text: the pages render it as text and link https only.

import type { StoreDict } from '@/lib/i18n/store-en';
import type { Project } from './catalogue';
import { STORE_BASE } from './config';
import type { Account } from './listing';
import { httpsUrl } from './safe';

export const CREATORS = `${STORE_BASE}/creators`;
const ACCOUNT = /^[1-9][0-9]{0,19}$/;
const LOGIN = /^[A-Za-z0-9](?:-?[A-Za-z0-9]){0,38}$/;
const HANDLE = /^[A-Za-z0-9_]{1,15}$/;

export interface Profile {
	name: string;
	bio: string;
	website?: string;
	discord?: string;
	/** An X handle, without its @. */
	x?: string;
}

export interface Publisher {
	account: Account;
	/** The GitHub login the publisher last signed in with. */
	login?: string;
	profile: Profile;
	/** Whether an admin verified them: their releases and media skip review. */
	verified: boolean;
}

/** A publisher in the catalogue, with their projects most downloaded first. */
export interface Creator {
	account: Account;
	projects: Project[];
	downloads: number;
}

export const isAccount = (provider: string, account: string) => provider === 'github' && ACCOUNT.test(account);
export const creatorPath = (a: Account) => `${CREATORS}/${a.provider}/${a.account_id}`;
export const sameAccount = (a: Account, b: Account) => a.provider === b.provider && a.account_id === b.account_id;

export function githubAvatar(a: Account): string | null {
	return isAccount(a.provider, a.account_id) ? `https://avatars.githubusercontent.com/u/${a.account_id}?s=192&v=4` : null;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** A publisher record as the directory sends it, or null when it isn't one. */
export function publisherOf(v: unknown): Publisher | null {
	if (!isObject(v) || !isObject(v.publisher) || !isObject(v.profile)) return null;
	const provider = text(v.publisher.provider);
	const account_id = text(v.publisher.account_id);
	if (!isAccount(provider, account_id)) return null;
	const p = v.profile;
	const login = text(v.login);
	const website = httpsUrl(text(p.website));
	const discord = httpsUrl(text(p.discord));
	const x = text(p.x);
	return {
		account: { provider, account_id },
		...(LOGIN.test(login) ? { login } : {}),
		profile: {
			name: text(p.name),
			bio: text(p.bio),
			...(website ? { website } : {}),
			...(discord ? { discord } : {}),
			...(HANDLE.test(x) ? { x } : {}),
		},
		verified: v.verified === true,
	};
}

/** What the pages call a publisher: their profile's name, else their login, else a generic name. */
export const displayName = (d: StoreDict, p: Publisher | null | undefined) => p?.profile.name || p?.login || d.creators.unnamed;

/** Each publisher in the catalogue, most downloaded first. */
export function creatorsOf(projects: Project[]): Creator[] {
	const by = new Map<string, Creator>();
	for (const p of projects) {
		const a = p.listing.publisher;
		const key = `${a.provider}/${a.account_id}`;
		const c = by.get(key) ?? { account: a, projects: [], downloads: 0 };
		c.projects.push(p);
		c.downloads += p.downloads;
		by.set(key, c);
	}
	const list = [...by.values()];
	for (const c of list) c.projects.sort((a, b) => b.downloads - a.downloads || a.name.localeCompare(b.name));
	return list.sort((a, b) => b.downloads - a.downloads || a.account.account_id.localeCompare(b.account.account_id));
}

/** The prototype's avatar for an account: a hue, and the cells of the left half of a 5 by 5
 *  pattern, mirrored, inside a 7 by 7 square. */
export function avatarOf(a: Account): { hue: number; cells: [number, number][] } {
	return avatarPattern(`${a.provider}:${a.account_id}`);
}

export function avatarPattern(from: string): { hue: number; cells: [number, number][] } {
	let seed = [...from].reduce((n, c) => (31 * n + c.charCodeAt(0)) >>> 0, 0);
	const hue = seed % 360;
	const cells: [number, number][] = [];
	for (let y = 1; y < 6; y++) {
		for (let x = 1; x < 4; x++) {
			seed = (seed * 16807) % 2147483647;
			if (seed % 2) cells.push([x, y]);
		}
	}
	return { hue, cells };
}
