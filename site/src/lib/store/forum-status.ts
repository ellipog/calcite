export type ForumMode = 'off' | 'read_only' | 'on';

/** Only an explicit mode can change the last known status. */
export async function requestForumMode(origin: string, timeoutMs: number): Promise<ForumMode | null> {
	try {
		const response = await fetch(origin + '/api/v1/forum/status', {
			cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(timeoutMs),
			// The staging gateway can decline a link check without a password prompt.
			headers: { accept: 'application/json', 'X-Calcite-Forum-Link': '1' },
		});
		if (!response.ok) return null;
		const status: unknown = await response.json();
		if (!status || typeof status !== 'object' || !('mode' in status)) return null;
		const { mode } = status;
		return mode === 'on' || mode === 'read_only' || mode === 'off' ? mode : null;
	} catch {
		return null;
	}
}

/** Share one check per tab. A failed refresh must leave an open editor mounted. */
export function browserForumStatus() {
	let mode: ForumMode = 'off';
	let until = 0;
	let pending: Promise<ForumMode> | undefined;
	return () => {
		if (Date.now() < until) return Promise.resolve(mode);
		pending ??= requestForumMode('', 4000).then((next) => {
			mode = next ?? mode;
			until = Date.now() + 10_000;
			pending = undefined;
			return mode;
		});
		return pending;
	};
}
