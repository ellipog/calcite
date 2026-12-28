// The creator performance page's numbers by UTC day: the directory's daily counts of each
// project's downloads, page views by source and saves (CAL-2310), and what a publisher's uploads
// show.

import { api } from './admin';
import type { Upload } from './studio';
import { SOURCES, type Source } from './visits';

export const PERIODS = [7, 14, 28] as const;
export type Period = (typeof PERIODS)[number];

export const METRICS = ['downloads', 'views', 'saves', 'conversion', 'uploads', 'approvals', 'releases'] as const;
export type Metric = (typeof METRICS)[number];
export type UploadMetric = 'uploads' | 'approvals' | 'releases';

/** One project's counts on one Unix day, as `GET /api/v1/activity` gives them. */
export interface ActivityDay {
	id: string;
	day: number;
	views: Record<Source, number>;
	saves: number;
	downloads: number;
}

/** Each of the publisher's projects' counts on the last `days` Unix days, at most 56. */
export const activity = (days: number) => api<{ activity: ActivityDay[] }>('GET', `/activity?days=${days}`).then((r) => r.activity);

const DAY = 86400;
const dayOf = (seconds: number) => Math.floor(seconds / DAY);

/** The publisher's own uploads, of every project or only `project`: after a hand-over, the list
 *  also has what the owner before published. */
export const ownUploads = (list: Upload[], project = '') => list.filter((u) => u.own_upload && (!project || u.id === project));

/** The times each metric counts in an upload, in Unix seconds. */
export function timesOf(metric: UploadMetric, list: Upload[]): number[] {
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

/** What `count` gives for each day of activity, summed on each of the `days` UTC days ending
 *  with the one `now` is in, oldest first. */
export function dailyActivity(list: ActivityDay[], count: (d: ActivityDay) => number, days: number, now: number): number[] {
	const last = dayOf(now);
	const out = new Array<number>(days).fill(0);
	for (const d of list) {
		const at = days - 1 - (last - d.day);
		if (at >= 0 && at < days) out[at] += count(d);
	}
	return out;
}

export const viewsOf = (d: ActivityDay) => SOURCES.reduce((n, s) => n + d.views[s], 0);

/** Downloads per page view, as a percentage, or null with no views. */
export const rate = (downloads: number, views: number): number | null => (views === 0 ? null : (downloads / views) * 100);

/** Each day's `rate`, 0 on a day with no views. */
export const dailyRate = (downloads: number[], views: number[]) => downloads.map((n, i) => rate(n, views[i]) ?? 0);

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

/** The change from one rate to another in percentage points, to one decimal, or null without both. */
export function points(current: number | null, previous: number | null): number | null {
	if (current === null || previous === null) return null;
	return Math.round((current - previous) * 10) / 10;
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
