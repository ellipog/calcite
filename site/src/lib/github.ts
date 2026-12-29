// The numbers on /github, which .github/workflows/github-stats.yml counts once a day with
// tools/github_stats.calx and keeps on the repo's `media` branch.

const NUMBERS_URL = 'https://raw.githubusercontent.com/ellipog/calcite/media/charts/other/github-stats/numbers.json';
const REVALIDATE_SECONDS = 900;

export interface GithubNumbers {
	/** The day it was counted. The daily numbers stop at the day before. */
	updated: string;
	/** The day of the first merged pull request. */
	first: string;
	merged: number;
	week: { merged: number; minutes: number };
	/** The last 7 days' CI runs. `slow` is what the slowest tenth takes at least, in minutes. */
	ci: { passed: number; failed: number; minutes: number; slow: number };
	days: { day: string; merged: number }[];
	/** Each day's medians, in minutes. */
	speed: { day: string; merge: number; ci: number }[];
	/** Merges by weekday and hour in UTC, 7 × 24 with Monday first. */
	hours: number[];
	/** Each day's pull requests by the model they name, split evenly when they name several. */
	models: { day: string; models: Record<string, number> }[];
	people: { login: string; id: number; merged: number }[];
}

// The last numbers read, for when GitHub is away for a moment.
let kept: GithubNumbers | null = null;

/** The numbers, or null when there are none to show. */
export async function githubNumbers(): Promise<GithubNumbers | null> {
	try {
		const r = await fetch(NUMBERS_URL, { next: { revalidate: REVALIDATE_SECONDS }, signal: AbortSignal.timeout(5000) });
		const numbers = r.ok ? readNumbers(await r.json()) : null;
		if (numbers) kept = numbers;
	} catch {
		// Falls through to the kept numbers.
	}
	return kept;
}

const count = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const day = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
const list = (v: unknown, ok: (e: Record<string, unknown>) => boolean) => Array.isArray(v) && v.length > 0 && v.every((e) => typeof e === 'object' && e !== null && ok(e));
const counts = (v: unknown, keys: string[]) => typeof v === 'object' && v !== null && keys.every((k) => count((v as Record<string, unknown>)[k]));
const share = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v > 0;

/** The file's numbers, or null when any part the page draws is missing or isn't what it should be. */
export function readNumbers(file: unknown): GithubNumbers | null {
	const f = (file ?? {}) as Record<string, unknown>;
	const ok =
		day(f.updated) &&
		day(f.first) &&
		count(f.merged) &&
		counts(f.week, ['merged', 'minutes']) &&
		counts(f.ci, ['passed', 'failed', 'minutes', 'slow']) &&
		list(f.days, (d) => day(d.day) && count(d.merged)) &&
		list(f.speed, (d) => day(d.day) && count(d.merge) && count(d.ci)) &&
		Array.isArray(f.hours) &&
		f.hours.length === 168 &&
		f.hours.every(count) &&
		list(f.models, (d) => {
			if (!day(d.day) || typeof d.models !== 'object' || d.models === null) return false;
			const parts = Object.entries(d.models);
			return parts.length > 0 && parts.every(([m, n]) => /^[a-z0-9-]+$/.test(m) && share(n));
		}) &&
		list(f.people, (p) => typeof p.login === 'string' && /^[A-Za-z0-9-]+$/.test(p.login) && count(p.id) && count(p.merged));
	return ok ? (file as GithubNumbers) : null;
}

/** How words in a model's id are written, where that isn't just a capital first letter. */
const WRITTEN: Record<string, string> = { gpt: 'GPT', deepseek: 'DeepSeek' };

/** A model's name from its id, so a new model needs no change here: `claude-opus-5-6` is Claude Opus 5.6. */
export const modelName = (id: string) =>
	id
		.replace(/(\d)-(?=\d)/g, '$1.')
		.split('-')
		.map((w) => WRITTEN[w] ?? w.charAt(0).toUpperCase() + w.slice(1))
		.join(' ');

/**
 * The bands of the models' chart: the most used models from the bottom up, at most `most` of them,
 * and then the rest together as null. Each day's shares add up to 1.
 */
export function modelBands(days: GithubNumbers['models'], most: number): { bands: (string | null)[]; shares: number[][] } {
	const totals = new Map<string, number>();
	for (const d of days) for (const [m, n] of Object.entries(d.models)) totals.set(m, (totals.get(m) ?? 0) + n);
	const ranked = [...totals].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([m]) => m);
	// one model alone isn't put under "Other", which would take as much room as its name
	const own = ranked.length > most + 1 ? ranked.slice(0, most) : ranked;
	const rest = own.length < ranked.length;
	return {
		bands: rest ? [...own, null] : own,
		shares: days.map((d) => {
			const all = Object.values(d.models).reduce((s, n) => s + n, 0);
			const mine = own.map((m) => (d.models[m] ?? 0) / all);
			return rest ? [...mine, Math.max(0, 1 - mine.reduce((s, v) => s + v, 0))] : mine;
		}),
	};
}
