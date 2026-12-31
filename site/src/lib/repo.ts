// What the site reads from the rest of the repo as it builds: the guide's Markdown, the plan's
// phases, the deliberate differences, the settings calcite.properties is written with, and the
// sample plugins. Server components only: it reads files.

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { defaultCalciteProperties } from '@/lib/calx-text';
import { DEFAULT_LOCALE, DOCS_DIR, type Locale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { headings, parse, plain, slugify } from '@/lib/markdown';
import { SESSION_SOURCE, scenarioNames } from '@/lib/scenario-source';

/** The repo, one up from site/. The build checks out the whole repo, so it's there as it builds. */
export const ROOT = join(process.cwd(), '..');
export const read = (path: string) => readFileSync(join(ROOT, path), 'utf8').replace(/\r\n/g, '\n');

/** Path of a localized doc under docs/i18n/<dir>/<path>, falling back to the canonical English file. */
export function localizedPath(path: string, locale: Locale = DEFAULT_LOCALE): string {
	if (locale === 'en') return path;
	const candidate = posix.join('docs/i18n', DOCS_DIR[locale], path);
	return existsSync(join(ROOT, candidate)) ? candidate : path;
}

export const readLocalized = (path: string, locale: Locale = DEFAULT_LOCALE) => read(localizedPath(path, locale));

/** The guide's pictures, each a PNG, served at `/docs-media/<name>`. */
const PICTURES = 'docs/guide/images';
export const pictureNames = () => readdirSync(join(ROOT, PICTURES)).filter((f) => f.endsWith('.png'));
export const readPicture = (name: string) => readFileSync(join(ROOT, PICTURES, name));

/** The address of the picture at `path` in the repo, and its size in pixels, from the PNG's header. */
export function pictureAt(path: string): { src: string; width: number; height: number } {
	const name = posix.basename(path);
	if (posix.dirname(path) !== PICTURES || !pictureNames().includes(name)) throw new Error(`${path}: the guide's pictures are PNG files in ${PICTURES}/`);
	const png = readPicture(name);
	return { src: `/docs-media/${name}`, width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

export interface Doc {
	slug: string;
	/** Canonical repo path (used for link resolution and git metadata). */
	path: string;
	/** Actual source file path in the repo (localized when translated). */
	sourcePath: string;
	group: string;
	title: string;
	description: string;
	body: string;
}

/** Front matter's plain `key: value` lines, and the Markdown after it. */
export function frontMatter(text: string): { meta: Record<string, string>; body: string } {
	const m = /^---\n([\s\S]*?)\n---\n/.exec(text);
	if (!m) return { meta: {}, body: text };
	const meta: Record<string, string> = {};
	for (const line of m[1].split('\n')) {
		const kv = /^([\w-]+):\s*(.*)$/.exec(line);
		if (kv && kv[2]) meta[kv[1]] = kv[2].replace(/^["']|["']$/g, '');
	}
	return { meta, body: text.slice(m[0].length) };
}

// A page without front matter, such as docs/pregen.md, takes its title from its heading and its
// description from its first paragraph.
function doc(slug: string, path: string, group: string, locale: Locale = DEFAULT_LOCALE): Doc {
	const sourcePath = localizedPath(path, locale);
	const { meta, body } = frontMatter(read(sourcePath));
	const h1 = /^# (.+)$/m.exec(body)?.[1] ?? slug;
	if (meta.description) return { slug, path, sourcePath, group, title: meta.title ?? h1, description: meta.description, body };
	// the first paragraph becomes the page's lead, so the body goes on from after it
	const rest = body.replace(/^# .+$/m, '').trim(), cut = rest.indexOf('\n\n');
	const first = (cut < 0 ? rest : rest.slice(0, cut)).replace(/[`*]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ');
	return { slug, path, sourcePath, group, title: meta.title ?? h1, description: first, body: `# ${h1}\n\n${cut < 0 ? '' : rest.slice(cut + 2)}` };
}

/** The dates of the pages in site/changed.json, which deploy/store/store.calx writes as it builds
 *  the image, since that has no git history. None without the file, or for what isn't a date. */
export function writtenDates(text: string): Map<string, string> {
	let all: unknown;
	try {
		all = JSON.parse(text);
	} catch {
		return new Map();
	}
	if (typeof all !== 'object' || all === null || Array.isArray(all)) return new Map();
	return new Map(
		Object.entries(all).filter((e): e is [string, string] => typeof e[1] === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(Z|[+-]\d\d:\d\d)$/.test(e[1]) && !Number.isNaN(Date.parse(e[1]))),
	);
}

// When a file last changed, from git, as an ISO date. In a shallow clone, where a file untouched
// since the clone's oldest commit would look as new as that commit, or without git, it's the date
// site/changed.json gives, or none.
const changes = new Map<string, string | undefined>();
let shallow: boolean | undefined;
let written: Map<string, string> | undefined;
export function changed(path: string): string | undefined {
	if (changes.has(path)) return changes.get(path);
	let at: string | undefined;
	try {
		const git = (...args: string[]) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
		shallow ??= git('rev-parse', '--is-shallow-repository') !== 'false';
		if (!shallow) at = git('log', '-1', '--format=%cI', '--', path) || undefined;
	} catch {
		shallow = true;
	}
	if (shallow) {
		const file = join(process.cwd(), 'changed.json');
		written ??= writtenDates(existsSync(file) ? readFileSync(file, 'utf8') : '');
		at = written.get(path);
	}
	changes.set(path, at);
	return at;
}

export const GUIDE = 'docs/guide/README.md';
const ABI_DIR = 'docs/plugins/api';
const HOST_API = 'plugins/api/HOST_API.md';
const builtDocs = new Map<Locale, Doc[]>();

/** Keep each index's reading order. The ABI has distinct pages with the same title. */
export function docs(locale: Locale = DEFAULT_LOCALE): Doc[] {
	const cached = builtDocs.get(locale);
	if (cached) return cached;
	const index = read(GUIDE);
	const list = index.slice(index.indexOf('## Pages'));
	const pages = [...list.matchAll(/^\d+\. \[[^\]]+\]\(([^)]+)\)$/gm)].map((m) => posix.join('docs/guide', m[1]));
	const slug = (p: string) => posix.basename(p, '.md');
	const g = getServerDict(locale).docPage.groups;
	const reference = doc('plugin-api', `${ABI_DIR}/README.md`, g.reference, locale);
	const files = [...reference.body.matchAll(/^\| \[[^\]]+\]\(([\w-]+\.md)\) \|/gm)].map((m) => m[1]);
	if (!files.length) throw new Error(`No reference pages found in ${reference.path}`);
	// The plugin guide pages HOST_API.md lists, less any the running guide already has.
	const plugins = pluginGuidePaths().filter((p) => !pages.includes(p));
	const group = g.plugins;
	const result = [
		...pages.map((p) => doc(slug(p), p, g.running, locale)),
		doc('host-api', HOST_API, group, locale),
		...plugins.map((p) => doc(slug(p), p, group, locale)),
		reference,
		...files.map((file) => doc(`plugin-api-${slug(file)}`, `${ABI_DIR}/${file}`, g.reference, locale)),
	];
	if (process.env.NODE_ENV === 'production') builtDocs.set(locale, result);
	return result;
}

/** The plugin guide pages, in the order HOST_API.md's "## Pages" list gives them. */
function pluginGuidePaths(): string[] {
	const host = read(HOST_API);
	return [...host.slice(host.indexOf('## Pages')).matchAll(/^\d+\. \[[^\]]+\]\(([^)]+)\)$/gm)].map((m) =>
		posix.normalize(posix.join(posix.dirname(HOST_API), m[1])),
	);
}

/** The plugin guide pages as the site shows them, in HOST_API.md's order. */
export function pluginGuides(locale: Locale = DEFAULT_LOCALE): Doc[] {
	const all = docs(locale);
	return pluginGuidePaths().map((p) => {
		const page = all.find((d) => d.path === p);
		if (!page) throw new Error(`${HOST_API} lists ${p}, which isn't a docs page`);
		return page;
	});
}

export function guideIndex(locale: Locale = DEFAULT_LOCALE): Doc {
	return doc('', GUIDE, '', locale);
}

export interface Difference {
	slug: string;
	title: string;
	kind: string;
	body: string;
}

/** How many cases the rig has for a probe: every case in every file in cases/<probe>/. */
export function probeCases(probe: string): number {
	const dir = join(ROOT, 'cases', probe);
	let n = 0;
	for (const f of readdirSync(dir)) if (f.endsWith('.json')) n += (JSON.parse(readFileSync(join(dir, f), 'utf8')).cases ?? []).length;
	return n;
}

export function differences(): Difference[] {
	return readdirSync(join(ROOT, 'rig/differences'))
		.filter((f) => f.endsWith('.md') && f !== 'README.md')
		.sort()
		.map((f) => {
			const { meta, body } = frontMatter(read(`rig/differences/${f}`));
			return { slug: f.replace(/\.md$/, ''), title: meta.title ?? f, kind: meta.kind ?? '', body: body.replace(/^# .+\n+/m, '') };
		});
}

export interface Decision {
	/** What's shown when its id is pointed at. */
	said: string;
	/** The file in the repo that has it. */
	path: string;
}

/** The decisions that are rows of docs/decisions.md, by id. A long one is told by its topic alone,
 *  which then says what was decided. */
export function decisionRows(text: string): [string, Decision][] {
	return [...text.matchAll(/^\| (D\d+) \| [^|]+ \| ([^|]+) \| ([^|]+) \|/gm)].map((m) => {
		const [topic, choice] = [m[2].trim(), m[3].trim()];
		return [m[1], { said: choice.length > 300 ? topic : `${topic}: ${choice}`, path: 'docs/decisions.md' }];
	});
}

/** The decision in a file of its own in docs/decisions/, by its heading: "# D2560: What was decided". */
export function decisionFile(text: string, path: string): [string, Decision][] {
	const m = /^# (D\d+): (.+)/.exec(text);
	return m ? [[m[1], { said: m[2].trim(), path }]] : [];
}

let DECISIONS: Map<string, Decision> | undefined;

/** Every decision by id, for the pages that cite them. */
export function decisions(): Map<string, Decision> {
	DECISIONS ??= new Map([
		...decisionRows(read('docs/decisions.md')),
		...readdirSync(join(ROOT, 'docs/decisions'))
			.filter((f) => /^D\d+\.md$/.test(f))
			.flatMap((f) => decisionFile(read(`docs/decisions/${f}`), `docs/decisions/${f}`)),
	]);
	return DECISIONS;
}

export interface Setting {
	name: string;
	value: string;
	about: string;
}

/** calcite.properties as a new server writes it: each setting, its default and its comment, from
 *  `default_text` in src/server/config.calx, the code that writes the file. A comment that names
 *  two settings ("a, b: ...") is each one's; a setting with no comment of its own, as a message's
 *  text under the switch that turns the messages on, says which setting it goes with. */
export function calciteSettings(): Setting[] {
	const out: Setting[] = [];
	let about: string[] = [], names: string[] = [], last = '';
	for (const line of defaultCalciteProperties(read('src/server/config.calx')).split('\n')) {
		if (line.startsWith('#')) {
			const t = line.replace(/^#\s?/, ''), named = /^([a-z-]+(?:, [a-z-]+)*): /.exec(t);
			if (named) {
				names = named[1].split(', ');
				about = [t.slice(named[0].length)];
			} else if (about.length && t) about.push(t);
			continue;
		}
		const kv = /^([a-z-]+)=(.*)$/.exec(line);
		if (!kv) continue;
		const text = about.length ? about.join(' ') : last ? `With ${last}.` : '';
		if (about.length) last = kv[1];
		out.push({ name: kv[1], value: kv[2], about: text.charAt(0).toUpperCase() + text.slice(1) });
		// a comment naming more settings after this one is theirs too
		if (names.indexOf(kv[1]) < 0 || names.indexOf(kv[1]) === names.length - 1) about = [];
	}
	if (out.length < 5) throw new Error('src/server/config.calx: default_text moved; fix calciteSettings in site/src/lib/repo.ts');
	return out;
}

export interface Phase {
	n: number;
	builds: string;
	gate: string;
	state: 'done' | 'now' | 'next';
	tasks: { id: string; text: string }[];
	gates: { id: string; text: string; done: boolean }[];
}

/** The plan's phases, from docs/PLAN.md's table and sections. A phase has passed once every gate in
 *  its section is ticked, and `passed` is the last of them with every phase before it passed too. */
export function phases(plan = read('docs/PLAN.md')): { phases: Phase[]; passed: number } {
	const rows = [...plan.matchAll(/^\| (\d) \| ([^|]+) \| ([^|]+) \|$/gm)];
	if (!rows.length) throw new Error('docs/PLAN.md: no table of phases ("| 0 | what it builds | its gate |"); fix it, or phases() in site/src/lib/repo.ts');
	const plain = (t: string) => t.replace(/\*\*/g, '').trim();
	const list = rows.map((r) => {
		const n = +r[1];
		const at = plan.search(new RegExp(`^## Phase ${n}:`, 'm'));
		const next = plan.slice(at + 1).search(/^## /m);
		const sec = at < 0 ? '' : plan.slice(at, next < 0 ? undefined : at + 1 + next);
		const gates = [...sec.matchAll(/^- \[( |x)\] \*\*(G\d+\.\d+)\*\* (.+)$/gm)].map((m) => ({ id: m[2], text: plain(m[3]), done: m[1] === 'x' }));
		if (!gates.length) throw new Error(`docs/PLAN.md: no gates under "## Phase ${n}:", as "- [x] **G${n}.1** ..."; fix it, or phases() in site/src/lib/repo.ts`);
		return {
			n,
			builds: r[2].trim(),
			gate: r[3].trim(),
			tasks: [...sec.matchAll(/^- \*\*(P\d+\.\d+)\*\* (.+)$/gm)].map((m) => ({ id: m[1], text: plain(m[2]) })),
			gates,
		};
	});
	const open = list.findIndex((p) => p.gates.some((g) => !g.done));
	const passed = (open < 0 ? list.length : open) - 1;
	return { passed, phases: list.map((p, i) => ({ ...p, state: i <= passed ? 'done' : i === passed + 1 ? 'now' : 'next' })) };
}

/** A section of a Markdown file: from its heading to the next heading as high or higher, without
 *  the heading itself. Matches either an exact heading line or an explicit `{#id}` / slugified id. */
export function section(md: string, headingOrId: string, { includeHeading = false } = {}): string {
	const lines = md.split('\n');
	const isId = headingOrId.startsWith('#') && !headingOrId.startsWith('##') && !headingOrId.includes(' ');
	const wantId = isId ? headingOrId.slice(1) : null;
	const at = lines.findIndex((l) => {
		const trimmed = l.trim();
		if (!wantId) return trimmed === headingOrId;
		const h = /^(#+) (.+)$/.exec(trimmed);
		if (!h) return false;
		const idMatch = /\s+\{#([a-z0-9-]+)\}\s*$/i.exec(h[2].trim());
		const id = idMatch ? idMatch[1] : slugify(h[2].trim());
		return id === wantId;
	});
	if (at < 0) throw new Error(`no "${headingOrId}" heading to show on the site`);
	const level = /^#+/.exec(lines[at].trim())![0].length, out: string[] = includeHeading ? [lines[at]] : [];
	let fenced = false;
	for (const l of lines.slice(at + 1)) {
		if (l.startsWith('```')) fenced = !fenced;
		const h = /^(#+) /.exec(l);
		if (!fenced && h && h[1].length <= level) break;
		out.push(l);
	}
	return out.join('\n').trim();
}

export interface Sample {
	id: string;
	name: string;
	stresses: string;
	path: string;
	code: string;
}

/** The sample plugins from the table in plugins/samples/README.md, with their code. */
export function samples(locale: Locale = DEFAULT_LOCALE): Sample[] {
	const index = readLocalized('plugins/samples/README.md', locale);
	return [...index.matchAll(/^\| ([^|]+) \| ([^|]+) \| \[`([^`]+)`\]\(([^)]+)\) \|$/gm)].map((m) => {
		// The label is relative to plugins/samples. The link can be relative to a translated README.
		const path = posix.join('plugins/samples', m[3]);
		return { id: posix.basename(path, '.calx'), name: m[1].trim(), stresses: m[2].trim(), path, code: read(path) };
	});
}

/** A Markdown table's rows, the header first, each cell trimmed: the first table in `md` whose
 *  header line passes `head`. */
function table(md: string, what: string, head: (line: string) => boolean): string[][] {
	const lines = md.split('\n'), at = lines.findIndex((l) => l.startsWith('|') && head(l));
	if (at < 0) throw new Error(`docs/hosting.md: no ${what} table; fix uptime() in site/src/lib/repo.ts`);
	const rows: string[][] = [];
	for (const l of lines.slice(at)) {
		if (!l.startsWith('|')) break;
		if (!/^\|[\s|:-]+\|$/.test(l)) rows.push(l.slice(1, -1).split('|').map((c) => c.trim()));
	}
	return rows;
}

export interface Uptime {
	/** The first hot restart in "How long it takes": players, and milliseconds from the freeze to the
	 *  new process having them. */
	restart: { players: number; freeze: number };
	crash: {
		/** Calcite's columns in "What a crash costs a player", each with its median and worst
		 *  seconds until players were back in play, out of `runs` crashes each. */
		ways: { name: string; back: [number, number] }[];
		runs: number;
		/** The most any rolled-back row lost at worst, in seconds, with Calcite's parts on and with
		 *  them off, saving as vanilla does, over `offRuns` kills. */
		rolled: number;
		offRolled: number;
		offRuns: number;
		/** Whether no crash with the parts on duplicated or lost an item, and the fewest and most
		 *  items the kills with them off duplicated, of `total`. */
		noneLost: boolean;
		offDuplicated: { low: number; high: number; total: number };
	};
}

/** What docs/hosting.md measured of hot restarts and crashes, from its own tables, for the home
 *  page. A table that moves or changes shape stops the build rather than show the wrong numbers. */
export function uptime(): Uptime {
	const md = read('docs/hosting.md');
	const strip = (t: string) => t.replace(/\*\*|`/g, '').trim();
	const fail = (what: string) => new Error(`docs/hosting.md: ${what} changed shape; fix uptime() in site/src/lib/repo.ts`);

	const hot = table(md, 'hot restart timing', (l) => l.includes('Freeze to handover'));
	const first = hot.find((r) => /`restart`$/.test(r[1] ?? ''));
	const ms = (c: string | undefined) => Number(/^(\d+) ms$/.exec(c ?? '')?.[1] ?? NaN);
	if (!first || !/\d/.test(first[0] ?? '') || !ms(first[2])) throw fail('the hot restart timing table');
	const restart = { players: Number(first[0]), freeze: ms(first[2]) };

	const cost = table(md, 'crash cost', (l) => l.includes('Panic on the server thread'));
	const row = (name: string) => cost.find((r) => strip(r[0]) === name) ?? (() => { throw fail(`the "${name}" row of the crash table`); })();
	const pair = (c: string): [number, number] => {
		const m = /^([\d.]+) \/ ([\d.]+)$/.exec(c);
		if (!m) throw fail(`the crash table's cell "${c}"`);
		return [Number(m[1]), Number(m[2])];
	};
	const back = row('Back in play'), on = [1, 2, 3], off = 4;
	const from = cost.findIndex((r) => strip(r[0]) === 'Rolled back'), to = cost.findIndex((r) => strip(r[0]) === 'Items duplicated or lost');
	if (cost[0].length !== 5 || from < 0 || to <= from + 1) throw fail('the crash table');
	const rolledRows = cost.slice(from + 1, to);
	const runs = Number(/(\d+) times each way/.exec(md)?.[1]), offRuns = Number(/(\d+) runs with the last save/.exec(md)?.[1]);
	if (!runs || !offRuns) throw fail('the line under "What a crash costs a player"');
	const lostRow = row('Items duplicated or lost');

	const dup = /^(\d+) to (\d+) of (\d+) duplicated$/.exec(lostRow[off]);
	if (!dup) throw fail('the crash table\'s "Items duplicated or lost" row');

	return {
		restart,
		crash: {
			ways: on.map((i) => ({ name: cost[0][i], back: pair(back[i]) })),
			runs,
			rolled: Math.max(...rolledRows.flatMap((r) => on.map((i) => pair(r[i])[1]))),
			offRolled: Math.max(...rolledRows.map((r) => pair(r[off])[1])),
			offRuns,
			noneLost: on.every((i) => lostRow[i] === 'None'),
			offDuplicated: { low: Number(dup[1]), high: Number(dup[2]), total: Number(dup[3]) },
		},
	};
}

export function compatibilityIndex(locale: Locale) {
	const running = getServerDict(locale).docPage.groups.running;
	const pages = docs(locale).filter((doc) => doc.group === running);
	const status = section(guideIndex(locale).body, '#what-works-today');
	const guides = parse(status).flatMap((block) => block.t === 'list' ? block.items.flatMap((item) =>
		item.flatMap((part) => part.t === 'p' ? [{
			title: plain(part.c).replace(/[;；]$/, ''), page: getServerDict(locale).home.whatWorksToday, path: '/docs#what-works-today',
		}] : [])) : []);
	for (const doc of pages) {
		const blocks = parse(doc.body);
		for (const h of headings(blocks)) guides.push({ title: plain(h.c), page: doc.title, path: `/docs/${doc.slug}#${h.id}` });
		if (!['console', 'pregen', 'profiling'].includes(doc.slug)) continue;
		let anchor = '';
		for (const block of blocks) {
			if (block.t === 'h') anchor = block.id;
			if (block.t !== 'table') continue;
			for (const [name, description] of block.rows) {
				if (name[0]?.t !== 'code' || !description) continue;
				guides.push({ title: `${plain(name)}: ${plain(description)}`, page: doc.title, path: `/docs/${doc.slug}#${anchor}` });
			}
		}
	}
	const tests = scenarioNames(read(SESSION_SOURCE)).map((id) => ({ id, name: id.replace(/^cal\d+-/, '').replaceAll('-', ' ') }));
	const changes = differences().map(({ title, slug }) => ({ title, slug }));
	return { guides, tests, changes };
}
