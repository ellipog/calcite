import { liveDirectory, type Get } from './api';

export type ForumMode = 'off' | 'read_only' | 'on';

/** Older directories, missing configuration and failed reads all leave discussions hidden. */
export async function readForumMode(get: Get | null): Promise<ForumMode> {
	const status = await get?.('/forum/status').catch(() => null);
	if (status && typeof status === 'object' && 'mode' in status && (status.mode === 'on' || status.mode === 'read_only')) return status.mode;
	return 'off';
}

/** liveDirectory uses React cache within a render and disables caching between requests. */
export async function forumMode(): Promise<ForumMode> {
	return readForumMode(liveDirectory());
}
