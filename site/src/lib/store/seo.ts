// What search engines get from the Store: whether its pages may be indexed, and its sitemap pages.

import type { Metadata } from 'next';
import type { Project } from './catalogue';
import { projectPath, STORE_BASE, tabPath, type Tab } from './config';
import { CREATORS, creatorPath, creatorsOf } from './creators';

/** Whether search engines may index the Store: only when the deployment sets STORE_PRIVATE=0, as it
 *  does at launch. Otherwise every Store page says noindex, nofollow and the sitemap leaves it out. */
export const indexed = (storePrivate: string | undefined) => storePrivate === '0';

export const STORE_INDEXED: boolean = indexed(process.env.STORE_PRIVATE);

/** For pages that are never indexed: Creator Studio and the admin pages. */
export const PRIVATE = { index: false, follow: false } satisfies Metadata['robots'];

export const storeRobots = (on = STORE_INDEXED): Metadata['robots'] => (on ? { index: true, follow: true } : PRIVATE);

const newest = (projects: Project[]) =>
	projects
		.map((p) => p.releases[0]?.published ?? '')
		.filter(Boolean)
		.sort()
		.at(-1);

/** The Store pages a sitemap lists, unprefixed, each with the day it last changed when known:
 *  the two browse pages, every plugin and port, the creator index and every creator. */
export function storePages(projects: Record<Tab, Project[]>): [path: string, modified?: string][] {
	const all = [...projects.plugins, ...projects.ports];
	return [
		[STORE_BASE, newest(projects.plugins)],
		[tabPath('ports'), newest(projects.ports)],
		...all.map((p): [string, string?] => [projectPath(p.tab, p.id), newest([p])]),
		[CREATORS, newest(all)],
		...creatorsOf(all).map((c): [string, string?] => [creatorPath(c.account), newest(c.projects)]),
	];
}
