// The Publishing & MCP tab's calls. MCP clients send a creator key as a bearer token to the
// directory's POST /mcp; the signed-in account lists, issues and revokes its keys here. An
// upload over MCP goes through the same review as one from the upload form: an admin's, or none for
// a verified creator.

import { api } from './admin';

/** One of the signed-in account's creator keys. The token itself is only in the answer that issued it. */
export interface CreatorKey {
	id: string;
	created: number;
}

/** The most keys an account can hold. */
export const KEYS_MAX = 10;

export const creatorKeys = () => api<{ keys: CreatorKey[] }>('GET', '/creator-keys').then((r) => r.keys);
export const issueCreatorKey = (token: string) => api<{ key: CreatorKey; token: string }>('POST', '/creator-keys', token);
export const revokeCreatorKey = (token: string, id: string) => api<null>('DELETE', `/creator-keys/${encodeURIComponent(id)}`, token);

/** The MCP address of the directory at `origin`. */
export const mcpUrl = (origin: string) => `${origin.replace(/\/+$/, '')}/mcp`;

/** The stdio agent's build command, run from the repository root. */
export const AGENT_BUILD = 'calx build src/directory/agent.calx -o build/directory-agent';

/** The directory's MCP tools and the arguments each requires. Only the stdio agent offers `upload_file`. */
export const MCP_TOOLS: readonly { name: string; required: readonly string[]; stdio?: true }[] = [
	{ name: 'list_projects', required: [] },
	{ name: 'get_project', required: ['project'] },
	{ name: 'create_project', required: ['project', 'kind', 'name', 'summary'] },
	{ name: 'update_project', required: ['project', 'revision'] },
	{ name: 'delete_project', required: ['project'] },
	{ name: 'list_media', required: ['project'] },
	{ name: 'upload_media', required: ['project', 'kind'] },
	{ name: 'delete_media', required: ['project', 'sha256'] },
	{ name: 'order_media', required: ['project', 'gallery'] },
	{ name: 'focus_media', required: ['project', 'sha256', 'focus'] },
	{ name: 'upload_release', required: ['project', 'revision', 'bundle'] },
	{ name: 'upload_file', required: ['project', 'revision', 'file'], stdio: true },
	{ name: 'list_releases', required: [] },
	{ name: 'get_release', required: ['sha256'] },
	{ name: 'withdraw_release', required: ['sha256'] },
	{ name: 'take_out_of_store', required: ['project'] },
	{ name: 'list_events', required: [] },
];
