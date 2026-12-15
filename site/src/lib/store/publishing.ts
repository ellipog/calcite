// The Publishing & MCP tab's one seam. The publishing server (CAL-1956) takes the prototype's
// request: POST {endpoint}/{role} with the role's key as a bearer token and {"name", "arguments"}
// as the body, and serves MCP at {endpoint}/mcp. Until MCP_ENDPOINT is set the tab sends the same
// calls through sessionTools to the directory's session routes. Neither can approve a release:
// every upload is staged for review as one from the upload form is.

import { api } from './admin';
import { mediaOf, uploadBundle, uploads, type Upload } from './studio';

/** Where the publishing server is, once there is one. */
export const MCP_ENDPOINT: string | null = null;

export type Role = 'publisher';

/** The tools the publishing server offers, and whether the directory can answer each today. */
export const TOOLS = {
	list_uploads: true,
	upload_state: true,
	upload_bundle: true,
	list_media: true,
	create_listing: false,
	update_listing: false,
	list_events: false,
} as const;
export type ToolName = keyof typeof TOOLS;

export interface ToolCall {
	name: ToolName;
	arguments: Record<string, unknown>;
}

export type Tools = (call: ToolCall) => Promise<unknown>;

/** A call the directory can't answer yet. */
export class Unavailable extends Error {
	constructor(readonly tool: string) {
		super(tool);
	}
}

const text = (args: Record<string, unknown>, key: string) => {
	const v = args[key];
	if (typeof v !== 'string' || !v) throw new TypeError(`${key} must be a string`);
	return v;
};

/** The tools as the signed-in session's directory routes answer them. */
export function sessionTools(token: string): Tools {
	return async ({ name, arguments: args }) => {
		switch (name) {
			case 'list_uploads':
				return { uploads: await uploads() };
			case 'upload_state':
				return api<{ upload: Upload }>('GET', `/uploads/${encodeURIComponent(text(args, 'sha256'))}`);
			case 'upload_bundle': {
				const file = args.bundle;
				if (!(file instanceof Blob)) throw new TypeError('bundle must be a file');
				return { upload: await uploadBundle(token, file) };
			}
			case 'list_media':
				return { media: await mediaOf(text(args, 'id')) };
			default:
				throw new Unavailable(name);
		}
	};
}

/** A refusal from the publishing server. */
export class PublishingError extends Error {
	constructor(
		readonly status: number,
		message: string,
	) {
		super(message);
	}
}

/** The tools as the publishing server answers them, in the prototype's request shape. */
export function serverTools(endpoint: string, role: Role, key: string): Tools {
	return async (call) => {
		const res = await fetch(`${endpoint.replace(/\/+$/, '')}/${role}`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
			body: JSON.stringify({ name: call.name, arguments: call.arguments }),
		});
		const value: unknown = await res.json().catch(() => null);
		if (!res.ok) {
			const e = (value ?? {}) as { error?: unknown };
			throw new PublishingError(res.status, typeof e.error === 'string' ? e.error : '');
		}
		return value;
	};
}

/** The MCP address a client connects to, or null before there's a server. */
export const mcpUrl = (endpoint: string | null = MCP_ENDPOINT) => (endpoint ? `${endpoint.replace(/\/+$/, '')}/mcp` : null);
