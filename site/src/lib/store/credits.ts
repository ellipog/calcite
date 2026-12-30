// Studio keeps invitations private. A reply names the invitation itself so an old
// tab cannot accept or remove a later invitation to the same plugin.
import { api, ApiError } from './admin';
import { isAccount, sameAccount } from './creators';
import { PLUGIN_ID, type Account } from './listing';

type Person = Account & { login: string | null };

export interface Credit {
	credit: number;
	id: string;
	publisher: Person;
	creator: Person;
	accepted: boolean;
}

const project = (id: string) => `/ids/${encodeURIComponent(id)}/credits`;
const person = (p: Person) => typeof p?.account_id === 'string' && isAccount(p.provider, p.account_id) && (p.login === null || typeof p.login === 'string');

/** The signed-in creator's invitations and credits, or the publisher's list for one project. */
export async function credits(id?: string): Promise<Credit[]> {
	const result = await api<{ credits: Credit[] }>('GET', id === undefined ? '/credits' : project(id));
	if (!Array.isArray(result?.credits) || !result.credits.every((c) =>
		Number.isSafeInteger(c?.credit) && c.credit > 0 && typeof c.id === 'string' && PLUGIN_ID.test(c.id) &&
		(id === undefined || id === c.id) && typeof c.accepted === 'boolean' &&
		person(c.publisher) && person(c.creator) && !sameAccount(c.publisher, c.creator)
	)) throw new TypeError('Invalid credit list');
	return result.credits;
}

export const inviteCredit = (token: string, id: string, login: string) => api<void>('POST', project(id), token, { login });
export const acceptCredit = (token: string, credit: number) => api<void>('POST', `/credits/${credit}/accept`, token);
export const removeCredit = (token: string, credit: number) => api<void>('DELETE', `/credits/${credit}`, token);

export function creditError(error: unknown) {
	if (!(error instanceof ApiError)) return null;
	switch (error.code) {
		case 'unknown_login':
		case 'bad_request': return 'unknown';
		case 'credit_conflict':
		case 'not_found': return 'conflict';
		case 'credit_limit': return 'limit';
		case 'self_invite': return 'self';
		default: return null;
	}
}
