// The numbers on /github, counted from single pull requests and CI runs. github-live.ts keeps those.

/** A merged pull request. Times are in seconds. */
export interface Pull {
	number: number;
	opened: number;
	merged: number;
	/** Empty for a bot or a deleted account. */
	login: string;
	id: number;
	models: string[];
	/** Empty in a list counted before titles were in it. */
	title: string;
}

/** A finished CI run on a pull request. */
export interface Run {
	id: number;
	started: number;
	passed: boolean;
	minutes: number;
}

type ModelDay = { day: string; models: Record<string, number> };
type Person = { login: string; id: number; merged: number };

/** What tools/github_stats.calx writes once a day. */
export interface Counted {
	/** When it was counted, in seconds. */
	counted: number;
	/** The day of the first merged pull request. */
	first: string;
	/** The pull requests merged before the ones listed one by one, summed. */
	before: { merged: number; people: Person[]; models: ModelDay[] };
	pulls: Pull[];
	runs: Run[];
}

export interface GithubNumbers {
	/** The current day, which the daily numbers end with. */
	today: string;
	first: string;
	merged: number;
	/** The last 7 days, up to now. */
	week: { merged: number; minutes: number };
	/** The last 7 days' CI runs. `slow` is what the slowest tenth takes at least, in minutes. */
	ci: { passed: number; failed: number; minutes: number; slow: number };
	days: { day: string; merged: number }[];
	/** Each day's medians, in minutes. */
	speed: { day: string; merge: number; ci: number }[];
	/** Merges by weekday and hour in UTC, 7 × 24 with Monday first. */
	hours: number[];
	/** Each day's pull requests by the model they name, split evenly when they name several. */
	models: ModelDay[];
	/** How many pull requests of the last four weeks name each model. One that names several counts for each. */
	named: Record<string, number>;
	people: Person[];
}

/** The newest pull requests made with a model, and how many there are in the last four weeks. */
export interface ModelPulls {
	total: number;
	pulls: Pick<Pull, 'number' | 'title' | 'login' | 'merged'>[];
}

const DAY = 86400;
/** Four weeks, so each weekday counts four times. */
const SHOWN_DAYS = 28;
/** A CI run shorter than this skipped the server tests, so its time says nothing about them. */
const SHORTEST_RUN = 3;
/** The speed chart starts on the first day with this many merges. */
const BUSY_DAY = 20;

const count = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
export const isModel = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9-]+$/.test(v);
const isLogin = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9-]+$/.test(v);
const share = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const every = (v: unknown, ok: (e: Record<string, unknown>) => boolean) => Array.isArray(v) && v.every((e) => typeof e === 'object' && e !== null && ok(e));

/** One id for a model that pull requests name in several ways: with how hard it was set to think, or with the 4 that Google dropped from Gemini's names. */
export const sameModel = (id: string) => id.replace(/(?<=.)-(minimal|low|medium|high|xhigh)$/, '').replace(/^gemini-4-(?=[a-z])/, 'gemini-');
const sameModels = (ids: string[]) => [...new Set(ids.map(sameModel))];

function sameDay({ day, models }: ModelDay): ModelDay {
	const sums: Record<string, number> = {};
	for (const [m, n] of Object.entries(models)) sums[sameModel(m)] = (sums[sameModel(m)] ?? 0) + n;
	return { day, models: sums };
}

/** The file's pull requests and runs, or null when any part is missing or isn't what it should be. */
export function readCounted(file: unknown): Counted | null {
	const f = (file ?? {}) as Record<string, unknown>;
	const before = (f.before ?? {}) as Record<string, unknown>;
	const ok =
		count(f.counted) &&
		isDay(f.first) &&
		count(before.merged) &&
		every(before.people, (p) => isLogin(p.login) && count(p.id) && count(p.merged)) &&
		every(before.models, (d) => isDay(d.day) && typeof d.models === 'object' && d.models !== null && Object.entries(d.models).every(([m, n]) => isModel(m) && share(n))) &&
		Array.isArray(f.pulls) &&
		f.pulls.length > 0 &&
		f.pulls.every((p) => Array.isArray(p) && [0, 1, 2, 4].every((i) => count(p[i])) && (p[3] === '' || isLogin(p[3])) && Array.isArray(p[5]) && p[5].every(isModel) && (p[6] === undefined || typeof p[6] === 'string')) &&
		Array.isArray(f.runs) &&
		f.runs.every((r) => Array.isArray(r) && r.length === 4 && r.every(count));
	if (!ok) return null;
	const sums = before as unknown as Counted['before'];
	return {
		counted: f.counted as number,
		first: f.first as string,
		before: { ...sums, models: sums.models.map(sameDay) },
		pulls: (f.pulls as [number, number, number, string, number, string[], string?][]).map(([number, opened, merged, login, id, models, title = '']) => ({ number, opened, merged, login, id, models: sameModels(models), title })),
		runs: (f.runs as number[][]).map(([id, started, passed, minutes]) => ({ id, started, passed: passed === 1, minutes })),
	};
}

/** The models on the last `AI-Models:` line, each once, spelled as tools/github_stats.calx does. */
export function modelsIn(body: string): string[] {
	const line = [...body.matchAll(/^[^\S\r\n]*AI-Models:(.*)$/gim)].at(-1)?.[1] ?? '';
	const keys = line.split(',').map((name) =>
		name
			.toLowerCase()
			.split('/')
			.at(-1)!
			.trim()
			.replace(/[ ._:]/g, '-')
			.replace(/[^a-z0-9-]/g, ''),
	);
	return [...new Set(keys.filter(Boolean))];
}

const seconds = (v: unknown) => (typeof v === 'string' ? Math.floor(Date.parse(v) / 1000) : NaN);

/** A merged pull request from GitHub's API or a webhook, or null when it isn't merged. */
export function readPull(v: unknown): Pull | null {
	const p = (v ?? {}) as Record<string, unknown>;
	const user = (p.user ?? {}) as Record<string, unknown>;
	const opened = seconds(p.created_at), merged = seconds(p.merged_at);
	if (!count(p.number) || !count(opened) || !count(merged)) return null;
	const person = user.type === 'User' && isLogin(user.login) && count(user.id);
	return {
		number: p.number,
		opened,
		merged,
		login: person ? (user.login as string) : '',
		id: person ? (user.id as number) : 0,
		models: sameModels(modelsIn(typeof p.body === 'string' ? p.body : '')),
		title: typeof p.title === 'string' ? p.title : '',
	};
}

/** A finished `rig` run on a pull request, or null for any other. A cancelled one doesn't count, as a newer push replaced it. */
export function readRun(v: unknown): Run | null {
	const r = (v ?? {}) as Record<string, unknown>;
	const started = seconds(r.created_at), minutes = Math.floor((seconds(r.updated_at) - seconds(r.run_started_at)) / 60);
	if (r.path !== '.github/workflows/rig.yml' || r.event !== 'pull_request' || r.status !== 'completed') return null;
	if ((r.conclusion !== 'success' && r.conclusion !== 'failure') || !count(r.id) || !count(started) || !count(minutes)) return null;
	return { id: r.id, started, passed: r.conclusion === 'success', minutes };
}

const dayOf = (day: number) => new Date(day * DAY * 1000).toISOString().slice(0, 10);

/** The value a share of `list` is under, in tenths: 5 is the median. 0 for an empty list. */
const tenth = (list: number[], tenths: number) => [...list].sort((a, b) => a - b)[Math.floor((list.length * tenths) / 10)] ?? 0;

const push = (to: Map<number, number[]>, day: number, n: number) => {
	const had = to.get(day);
	if (had) had.push(n);
	else to.set(day, [n]);
};

const recent = (p: Pull, now: number) => p.merged >= now - SHOWN_DAYS * DAY;

/** The last four weeks' pull requests that name `model`, newest first, at most `limit` of them. */
export function pullsWith(pulls: Pull[], model: string, limit: number, now: number): ModelPulls {
	const all = pulls.filter((p) => recent(p, now) && p.models.includes(model)).sort((a, b) => b.merged - a.merged || b.number - a.number);
	return { total: all.length, pulls: all.slice(0, limit).map(({ number, title, login, merged }) => ({ number, title, login, merged })) };
}

/** The page's numbers as they are at `now`, in seconds. */
export function countNumbers(c: Counted, now: number): GithubNumbers {
	const today = Math.floor(now / DAY), week = now - 7 * DAY;
	const waits = new Map<number, number[]>(), tests = new Map<number, number[]>(), parts = new Map<number, Record<string, number>>();
	const people = new Map(c.before.people.map((p) => [p.login, { ...p }]));
	const hours = Array.from({ length: 168 }, () => 0);
	const named: Record<string, number> = {};
	const weekWaits: number[] = [], weekTests: number[] = [];
	for (const p of c.pulls) {
		const day = Math.floor(p.merged / DAY), wait = Math.floor((p.merged - p.opened) / 60);
		push(waits, day, wait);
		if (p.merged >= week) weekWaits.push(wait);
		// 1 January 1970 was a Thursday, and the week starts on Monday
		if (recent(p, now)) hours[((day + 3) % 7) * 24 + (Math.floor(p.merged / 3600) % 24)]++;
		if (p.login) {
			const who = people.get(p.login);
			if (who) who.merged++;
			else people.set(p.login, { login: p.login, id: p.id, merged: 1 });
		}
		if (p.models.length === 0) continue;
		if (recent(p, now)) for (const m of p.models) named[m] = (named[m] ?? 0) + 1;
		const had = parts.get(day) ?? {};
		for (const m of p.models) had[m] = (had[m] ?? 0) + 1 / p.models.length;
		parts.set(day, had);
	}

	let passed = 0, failed = 0;
	for (const r of c.runs) {
		const lately = r.started >= week;
		if (lately && r.passed) passed++;
		if (lately && !r.passed) failed++;
		if (!r.passed || r.minutes < SHORTEST_RUN) continue;
		push(tests, Math.floor(r.started / DAY), r.minutes);
		if (lately) weekTests.push(r.minutes);
	}

	const days: GithubNumbers['days'] = [], speed: GithubNumbers['speed'] = [];
	for (let d = today - SHOWN_DAYS + 1; d <= today; d++) {
		const day = dayOf(d), wait = waits.get(d) ?? [], test = tests.get(d);
		if (day >= c.first) days.push({ day, merged: wait.length });
		if (speed.length === 0 && wait.length < BUSY_DAY) continue;
		if (wait.length > 0 && test) speed.push({ day, merge: tenth(wait, 5), ci: tenth(test, 5) });
	}
	return {
		today: dayOf(today),
		first: c.first,
		merged: c.before.merged + c.pulls.length,
		week: { merged: weekWaits.length, minutes: tenth(weekWaits, 5) },
		ci: { passed, failed, minutes: tenth(weekTests, 5), slow: tenth(weekTests, 9) },
		days,
		speed,
		hours,
		models: [...c.before.models, ...[...parts].sort(([a], [b]) => a - b).map(([d, models]) => ({ day: dayOf(d), models }))],
		named,
		people: [...people.values()].sort((a, b) => b.merged - a.merged || (a.login < b.login ? -1 : 1)),
	};
}

/** How words in a model's id are written, where that isn't just a capital first letter. */
const WRITTEN: Record<string, string> = { gpt: 'GPT', glm: 'GLM', deepseek: 'DeepSeek', minimax: 'MiniMax' };

/** A model's name from its id, so a new model needs no change here: `claude-opus-5-6` is Claude Opus 5.6. */
export const modelName = (id: string) =>
	id
		.replace(/(\d)-(?=\d)/g, '$1.')
		.split('-')
		.map((w) => WRITTEN[w] ?? w.charAt(0).toUpperCase() + w.slice(1))
		.join(' ');

/**
 * The bands of the models' chart: the most used models from the bottom up, at most `most` of them,
 * and then the rest together as null. `also` gets a band of its own even when it's one of the rest.
 * Each day's shares add up to 1.
 */
export function modelBands(days: GithubNumbers['models'], most: number, also: string | null = null): { bands: (string | null)[]; shares: number[][] } {
	const totals = new Map<string, number>();
	for (const d of days) for (const [m, n] of Object.entries(d.models)) totals.set(m, (totals.get(m) ?? 0) + n);
	const ranked = [...totals].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([m]) => m);
	// one model alone isn't put under "Other", which would take as much room as its name
	const own = ranked.length > most + 1 ? ranked.slice(0, most) : [...ranked];
	if (also !== null && ranked.includes(also) && !own.includes(also)) own.push(also);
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
