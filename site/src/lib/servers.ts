// How many Calcite servers are running, from the service that counts their heartbeats
// (deploy/heartbeat/). A server is active when it reported in the last 90 minutes.

import { SITE } from '@/lib/site';

const COUNT_URL = process.env.CALCITE_HEARTBEAT_URL ?? `${SITE.url}/api/heartbeat`;
const REVALIDATE_SECONDS = 300;

/** The number of active servers, or null when there's no count to show. */
export async function activeServers(): Promise<number | null> {
	try {
		const r = await fetch(COUNT_URL, { next: { revalidate: REVALIDATE_SECONDS }, signal: AbortSignal.timeout(3000) });
		return r.ok ? readCount(await r.json()) : null;
	} catch {
		return null;
	}
}

/** The active servers in the service's answer, or null when it has none. */
export function readCount(answer: unknown): number | null {
	const active = (answer as { active?: unknown } | null)?.active;
	return typeof active === 'number' && Number.isSafeInteger(active) && active > 0 ? active : null;
}
