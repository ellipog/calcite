// Where the store lives and the one command line it shows. Moving the store is this constant plus
// redirects.

export const STORE_BASE = '/plugins';

export type Tab = 'plugins' | 'ports';

export const tabPath = (tab: Tab) => (tab === 'plugins' ? STORE_BASE : `${STORE_BASE}/ports`);
export const projectPath = (tab: Tab, id: string) => (tab === 'plugins' ? `${STORE_BASE}/${id}` : `${STORE_BASE}/ports/${id}`);

/** The server's commands (D2520), which docs/guide/installing-plugins.md explains. */
export const INSTALL_COMMAND = { install: '/plugin install', update: '/plugin update', updateArgs: 'all' } as const;

export const ADMIN = `${STORE_BASE}/admin`;
export const STUDIO = `${STORE_BASE}/studio`;
export type StudioTab = 'overview' | 'releases' | 'media' | 'preview' | 'listing';
export const STUDIO_TABS: readonly StudioTab[] = ['overview', 'releases', 'media', 'preview', 'listing'];
/** A project's creator page. IDs aren't known when the site is built, so the ID is in the query. */
export const studioPath = (id: string, tab: StudioTab = 'overview') =>
	`${STUDIO}/project?id=${encodeURIComponent(id)}${tab === 'overview' ? '' : `&tab=${tab}`}`;
