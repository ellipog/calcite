import { liveDirectory } from './api';
import { readForumMode, type ForumMode } from './forum-status';

export type { ForumMode } from './forum-status';

/** liveDirectory uses React cache within a render and disables caching between requests. */
export async function forumMode(): Promise<ForumMode> {
	return readForumMode(liveDirectory());
}
