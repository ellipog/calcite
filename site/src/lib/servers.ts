// How many Calcite servers are running, from the service that counts their heartbeats
// (deploy/heartbeat/). A server is active when it reported in the last 90 minutes.

import { SITE } from '@/lib/site';

const COUNT_URL = process.env.CALCITE_HEARTBEAT_URL ?? `${SITE.url}/api/heartbeat`;
const REVALIDATE_SECONDS = 300;
const SHOWN_DAYS = 30;
const DAY_MS = 86_400_000;
const KEPT_MS = 3_600_000;

export interface ServerDay {
	/** The day in UTC, such as `2026-12-27`. */
	day: string;
	/** The most servers active at once, or null for a day that wasn't counted. */
	most: number | null;
}

export interface ServerCount {
	active: number;
	/** Every day from the first shown to the last, the oldest first. */
	days: ServerDay[];
}

// The last count read, for when the service is away for a moment: a page made then stays for minutes.
let kept: { count: ServerCount; at: number } | null = null;

/** The active servers and the last days, or null when there's nothing to show. */
export async function activeServers(): Promise<ServerCount | null> {
	try {
		const r = await fetch(COUNT_URL, { next: { revalidate: REVALIDATE_SECONDS }, signal: AbortSignal.timeout(3000) });
		const count = r.ok ? readCount(await r.json()) : null;
		if (count) {
			kept = { count, at: Date.now() };
			return count;
		}
	} catch {
		// Falls through to the kept count.
	}
	return kept && Date.now() - kept.at < KEPT_MS ? kept.count : null;
}

const count = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0;

/** The count in the service's answer, or null when it has none or too few days for a chart. */
export function readCount(answer: unknown): ServerCount | null {
	const { active, days } = (answer ?? {}) as { active?: unknown; days?: unknown };
	if (!count(active) || !Array.isArray(days)) return null;
	const most = new Map<number, number>();
	for (const d of days as ({ day?: unknown; most?: unknown } | null)[]) {
		if (typeof d?.day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(d.day) || !count(d.most)) continue;
		const at = Date.parse(`${d.day}T00:00:00Z`);
		if (!Number.isNaN(at)) most.set(at, d.most);
	}
	if (most.size < 2) return null;
	const last = Math.max(...most.keys());
	const first = Math.max(Math.min(...most.keys()), last - (SHOWN_DAYS - 1) * DAY_MS);
	const shown: ServerDay[] = [];
	for (let at = first; at <= last; at += DAY_MS) shown.push({ day: new Date(at).toISOString().slice(0, 10), most: most.get(at) ?? null });
	return { active, days: shown };
}
