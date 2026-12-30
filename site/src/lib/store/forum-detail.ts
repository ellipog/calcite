import type { Thread } from './forum';

export const DIRECTORY_SESSION = 'calcite_directory_session';

/** Page visibility and metadata use the same access checks as the browser. Only the session
 *  cookie goes to the configured directory. Never forward it to a redirect or a shared cache. */
export async function readThread(id: string, session?: string, base = process.env.CALCITE_DIRECTORY_URL): Promise<Thread | null> {
	const root = base?.trim().replace(/\/+$/, '');
	if (!root || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return null;
	const headers = new Headers({ accept: 'application/json' });
	if (session && /^[A-Za-z0-9_-]{43}$/.test(session)) headers.set('cookie', DIRECTORY_SESSION + '=' + session);
	const response = await fetch(root + '/api/v1/forum/' + id + '?limit=1', {
		headers, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(3000),
	});
	if (response.status === 404) return null;
	if (!response.ok) throw new Error('Directory unavailable');
	const { thread } = await response.json();
	if (thread?.id !== Number(id)) throw new Error('Invalid forum response');
	return thread;
}
