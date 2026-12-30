// What search engines get from the Store: whether its pages may be indexed, and its sitemap pages.

import type { Metadata } from 'next';
import type { Project } from './catalogue';
import { FORUM_BASE, projectPath, STORE_BASE, tabPath } from './config';
import { CREATORS, creatorPath, creatorsOf } from './creators';
import type { ForumMode } from './forum-mode';

/** Opt in to Store indexing and sitemap inclusion. */
export const indexed = (storeIndexable: string | undefined) => storeIndexable === '1';

export const STORE_INDEXED: boolean = indexed(process.env.STORE_INDEXABLE);

/** Creator Studio, admin pages and individual discussions are never indexed. */
export const PRIVATE = { index: false, follow: false } satisfies Metadata['robots'];

export const storeRobots = (on = STORE_INDEXED): Metadata['robots'] => (on ? { index: true, follow: true } : PRIVATE);

const newest = (projects: Project[]) =>
	projects
		.map((p) => p.releases[0]?.published ?? '')
		.filter(Boolean)
		.sort()
		.at(-1);

/** The Store pages a sitemap lists, unprefixed, each with the day it last changed when known:
 *  the browse page, its mod ports, every project, the creator index, each creator and any public forum. */
export function storePages(projects: Project[], forumMode: ForumMode = 'off'): [path: string, modified?: string][] {
	const pages: [string, string?][] = [
		[STORE_BASE, newest(projects)],
		[tabPath('ports'), newest(projects.filter((p) => p.tab === 'ports'))],
		...projects.map((p): [string, string?] => [projectPath(p.id), newest([p])]),
		[CREATORS, newest(projects)],
		...creatorsOf(projects).map((c): [string, string?] => [creatorPath(c.account), newest(c.projects)]),
	];
	if (forumMode !== 'off') pages.push([FORUM_BASE, undefined]);
	return pages;
}
