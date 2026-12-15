// The creator performance page's numbers, worked out from a publisher's uploads by UTC day.
// Downloads aren't counted by the directory yet (CAL-1957): DOWNLOADS is where their daily
// totals come in, and until then the page shows they aren't counted.

import type { Upload } from './studio';

export const PERIODS = [7, 14, 28] as const;
export type Period = (typeof PERIODS)[number];

export const METRICS = ['downloads', 'uploads', 'approvals', 'releases'] as const;
export type Metric = (typeof METRICS)[number];

/** Daily download totals per project, oldest first, ending today, once the directory counts them. */
export const DOWNLOADS: ((id: string) => Promise<number[]>) | null = null;

const DAY = 86400;
const dayOf = (seconds: number) => Math.floor(seconds / DAY);

/** The times each metric counts in an upload, in Unix seconds. */
export function timesOf(metric: Exclude<Metric, 'downloads'>, list: Upload[]): number[] {
	const out: number[] = [];
	for (const u of list) {
		if (metric === 'uploads') out.push(u.staged_at);
		else if (metric === 'approvals' && u.state === 'approved' && u.decided_at !== null) out.push(u.decided_at);
		else if (metric === 'releases' && u.published_at !== null) out.push(u.published_at);
	}
	return out;
}

/** How many of the times fall on each of the `days` UTC days ending with the one `now` is in,
 *  oldest first. */
export function daily(times: number[], days: number, now: number): number[] {
	const last = dayOf(now);
	const out = new Array<number>(days).fill(0);
	for (const t of times) {
		const at = days - 1 - (last - dayOf(t));
		if (at >= 0 && at < days) out[at]++;
	}
	return out;
}

/** This period and the one before it, from a series of 2 * days, oldest first. */
export function split(series: number[], days: number): { current: number[]; previous: number[] } {
	return { current: series.slice(-days), previous: series.slice(-2 * days, -days) };
}

export const total = (series: number[]) => series.reduce((a, b) => a + b, 0);

/** The change from `previous` to `current` as a whole percentage, or null when there was nothing before. */
export function change(current: number, previous: number): number | null {
	if (previous === 0) return null;
	return Math.round(((current - previous) / previous) * 100);
}

/** The YYYY-MM-DD dates of the `days` UTC days ending with the one `now` is in, oldest first. */
export function dates(days: number, now: number): string[] {
	const last = dayOf(now);
	return Array.from({ length: days }, (_, i) => new Date((last - days + 1 + i) * DAY * 1000).toISOString().slice(0, 10));
}

/** A CSV cell: quoted when it needs to be, and never read as a formula by a spreadsheet. */
function cell(value: string | number): string {
	let s = String(value);
	if (typeof value === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
	return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function csv(header: string[], rows: (string | number)[][]): string {
	return [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
