// Where the store lives and the one command line it shows. Moving the store is this constant plus
// redirects.

export const STORE_BASE = '/store';

export type Tab = 'plugins' | 'ports';

export const tabPath = (tab: Tab) => (tab === 'plugins' ? STORE_BASE : `${STORE_BASE}/ports`);
export const projectPath = (tab: Tab, id: string) => `${STORE_BASE}/${tab}/${id}`;

/** Provisional: no install command is decided yet (slice D). Shown only while the store is internal,
 *  beside a line saying it's a preview. */
export const INSTALL_COMMAND = { install: '/plugin install', update: '/update', updateArgs: '--plugins' } as const;
