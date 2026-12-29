// The pull requests and CI runs behind /github. .github/workflows/github-stats.yml lists them all
// once a day on the repo's `media` branch. What GitHub's webhook has said since goes on top, and
// after a restart so does what GitHub's API says was missed. All of it is in this process's memory.

import { createHash, timingSafeEqual } from 'node:crypto';
import { countNumbers, pullsWith, readCounted, readPull, readRun, type Counted, type GithubNumbers, type ModelPulls, type Pull, type Run } from './github';

const LIST_URL = 'https://raw.githubusercontent.com/ellipog/calcite/media/charts/other/github-stats/events.json';
const API = 'https://api.github.com/repos/ellipog/calcite';
const LIST_SECONDS = 900;
/** The SHA-256 of the key in the webhook's address. The key is random and 64 characters long, so its hash can be read by anyone. */
const KEY_HASH = 'e0f8c95ee873752b525a41d870f1690cbace8bb9bb5b0ee163b11085dc1465cc';
/** What came in this long before a new list was counted is kept, as the count may have missed it. */
const OVERLAP = 600;
/** A run that was started this long before the list was counted may have finished after it. */
const LONGEST_RUN = 3 * 3600;
/** The download page asks the same API, which allows 60 calls an hour, so these are left for it. */
const CALLS_LEFT = 25;
const MOST_PAGES = 5, MOST_OPEN = 2000;

/** An open page's connection. */
interface Page {
	send: (version: string) => void;
	close: () => void;
}

interface Live {
	list: Counted | null;
	listed: number;
	/** By `pull 12` or `run 34`, with when it came in. */
	seen: Map<string, { at: number; pull?: Pull; run?: Run }>;
	/** When the missed ones were last asked for, and whether that worked. */
	asked: number;
	caught: boolean;
	asking: Promise<void> | null;
	open: Set<Page>;
}

// The page and the API routes are bundled apart, so this can't be a variable of the module.
const shared = globalThis as typeof globalThis & { calciteGithub?: Live };
function live(): Live {
	if (shared.calciteGithub) return shared.calciteGithub;
	const l: Live = { list: null, listed: 0, seen: new Map(), asked: 0, caught: false, asking: null, open: new Set() };
	// Next waits for every connection before it stops, and these would stay open until it's killed
	process.once('SIGTERM', () => l.open.forEach((page) => page.close()));
	return (shared.calciteGithub = l);
}

const seconds = () => Math.floor(Date.now() / 1000);

/** Reads the daily list when the last one is old. A list that can't be read leaves the last one in place. */
async function readList(l: Live) {
	if (l.list && seconds() - l.listed < LIST_SECONDS) return;
	try {
		const r = await fetch(LIST_URL, { next: { revalidate: LIST_SECONDS }, signal: AbortSignal.timeout(5000) });
		const list = r.ok ? readCounted(await r.json()) : null;
		if (!list) return;
		l.listed = seconds();
		if (list.counted <= (l.list?.counted ?? 0)) return;
		l.list = list;
		for (const [key, s] of l.seen) if (s.at < list.counted - OVERLAP) l.seen.delete(key);
	} catch {
		// The last list stays.
	}
}

/** The list with everything newer in its place. */
export function merged(list: Counted, seen: Iterable<{ pull?: Pull; run?: Run }>): Counted {
	const from = Math.floor(list.counted / 86400 - 28) * 86400;
	const pulls = new Map(list.pulls.map((p) => [p.number, p])), runs = new Map(list.runs.map((r) => [r.id, r]));
	for (const { pull, run } of seen) {
		// one from before the list's days is in its sums already
		if (pull && pull.merged >= from) pulls.set(pull.number, pull);
		if (run && run.started >= from) runs.set(run.id, run);
	}
	return { ...list, pulls: [...pulls.values()], runs: [...runs.values()] };
}

/** The numbers and which version of them it is, or null when there are none to show. */
export async function githubNumbers(): Promise<{ numbers: GithubNumbers; version: string } | null> {
	const l = live();
	await readList(l);
	return l.list && { numbers: countNumbers(merged(l.list, l.seen.values()), seconds()), version: version(l) };
}

/** The newest pull requests made with a model, or null when there's no list to look in. */
export async function githubPulls(model: string, limit: number): Promise<ModelPulls | null> {
	const l = live();
	await readList(l);
	return l.list && pullsWith(merged(l.list, l.seen.values()).pulls, model, limit, seconds());
}

function version(l: Live): string {
	const seen = [...l.seen].map(([key, { pull, run }]) => `${key} ${JSON.stringify(pull ?? run)}`).sort();
	return createHash('sha256').update(`${l.list?.counted}\n${seen.join('\n')}`).digest('hex').slice(0, 16);
}

function keep(l: Live, { pull, run }: { pull?: Pull | null; run?: Run | null }): boolean {
	const at = seconds();
	if (pull) l.seen.set(`pull ${pull.number}`, { at, pull });
	if (run) l.seen.set(`run ${run.id}`, { at, run });
	return Boolean(pull || run);
}

export function isKey(key: string | null, hash = KEY_HASH): boolean {
	const has = Buffer.from(hash, 'hex');
	const is = createHash('sha256').update(key ?? '').digest();
	return has.length === is.length && timingSafeEqual(has, is);
}

/** Takes one of the webhook's messages. True when the numbers may have changed. */
export function take(event: string | null, message: unknown): boolean {
	const m = (message ?? {}) as Record<string, unknown>;
	if ((m.repository as Record<string, unknown> | undefined)?.full_name !== 'ellipog/calcite') return false;
	if (event === 'pull_request' && (m.action === 'closed' || m.action === 'edited')) return keep(live(), { pull: readPull(m.pull_request) });
	if (event === 'workflow_run' && m.action === 'completed') return keep(live(), { run: readRun(m.workflow_run) });
	return false;
}

/** Goes through a list in GitHub's API, newest first, until `old` says the rest was counted. */
async function pages(path: string, items: (body: unknown) => unknown, each: (item: unknown) => boolean) {
	for (let page = 1; page <= MOST_PAGES; page++) {
		const r = await fetch(`${API}/${path}&per_page=100&page=${page}`, {
			headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'calcite-site' },
			cache: 'no-store',
			signal: AbortSignal.timeout(15000),
		});
		if (!r.ok) throw new Error(`GitHub said ${r.status}`);
		const list = items(await r.json());
		if (!Array.isArray(list)) throw new Error('GitHub gave no list');
		let done = list.length < 100;
		for (const item of list) if (each(item)) done = true;
		if (done) return;
		if (Number(r.headers.get('x-ratelimit-remaining')) < CALLS_LEFT) throw new Error('Too few calls left');
	}
}

/** Asks GitHub for what came after the daily list, once after each start. Tried again after 15 minutes when it fails. */
export async function catchUp(): Promise<void> {
	const l = live();
	await readList(l);
	if (l.asking) return l.asking;
	if (!l.list || l.caught || seconds() - l.asked < LIST_SECONDS) return;
	l.asked = seconds();
	const since = l.list.counted - OVERLAP;
	const time = (item: unknown, field: string) => Date.parse(String((item as Record<string, unknown>)?.[field])) / 1000;
	// the webhook's own message is at least as new
	const add = (key: string, what: { pull?: Pull | null; run?: Run | null }) => !l.seen.has(key) && keep(l, what);
	l.asking = (async () => {
		try {
			await pages('pulls?state=closed&sort=updated&direction=desc', (b) => b, (item) => {
				const pull = readPull(item);
				if (pull) add(`pull ${pull.number}`, { pull });
				return time(item, 'updated_at') < since;
			});
			const from = new Date((since - LONGEST_RUN) * 1000).toISOString().slice(0, 19);
			await pages(`actions/workflows/rig.yml/runs?event=pull_request&status=completed&created=${encodeURIComponent(`>=${from}Z`)}`, (b) => (b as { workflow_runs?: unknown }).workflow_runs, (item) => {
				const run = readRun(item);
				if (run) add(`run ${run.id}`, { run });
				return false;
			});
			l.caught = true;
			tell();
		} catch (e) {
			console.warn(`github: catching up failed, trying again later: ${e instanceof Error ? e.message : e}`);
		} finally {
			l.asking = null;
		}
	})();
	return l.asking;
}

/** Tells every open page which version there is now. */
export function tell() {
	const l = live(), v = version(l);
	for (const page of l.open) page.send(v);
}

/** Tells `page` about every change, until what this returns is called. Null when too many pages are open. */
export function listen(page: Page): (() => void) | null {
	const { open } = live();
	if (open.size >= MOST_OPEN) return null;
	open.add(page);
	return () => open.delete(page);
}
