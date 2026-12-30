import { cache } from 'react';
import { requestForumMode, type ForumMode } from './forum-status';

export type { ForumMode } from './forum-status';

/** Forum routes and their metadata share a single check within each server render. */
export const forumMode = cache(async (): Promise<ForumMode> => {
	const root = process.env.CALCITE_DIRECTORY_URL?.trim().replace(/\/+$/, '');
	if (!root) return 'off';
	return (await requestForumMode(root, 750)) ?? 'off';
});
