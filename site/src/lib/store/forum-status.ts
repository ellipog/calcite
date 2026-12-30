import type { Get } from './api';

export type ForumMode = 'off' | 'read_only' | 'on';

/** Older directories, missing configuration and failed reads all leave discussions hidden. */
export async function readForumMode(get: Get | null): Promise<ForumMode> {
	const status = await get?.('/forum/status').catch(() => null);
	if (!status || typeof status !== 'object' || !('mode' in status)) return 'off';
	return status.mode === 'on' || status.mode === 'read_only' ? status.mode : 'off';
}

/** One short request. A slow or older directory leaves optional links out of the page. */
export function requestForumMode(origin: string) {
	return readForumMode(async (path) => {
		const response = await fetch(origin + '/api/v1' + path, {
			cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(750),
			// The staging gateway can decline a link check without a password prompt.
			headers: { accept: 'application/json', 'X-Calcite-Forum-Link': '1' },
		});
		return response.ok ? response.json() : null;
	});
}

/** Only cache the public switch in the current tab. Share an in-flight check across links. */
export function browserForumStatus() {
	let last: { until: number; mode: Promise<ForumMode> } | undefined;
	return () => {
		const now = Date.now();
		if (!last || now >= last.until) last = { until: now + 10_000, mode: requestForumMode('') };
		return last.mode;
	};
}
