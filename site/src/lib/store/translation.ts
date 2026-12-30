// Creators' texts in the reader's language, translated by the browser itself with its Translator
// API. The texts never leave the reader's computer and nothing is kept on the server. A browser
// without the API shows them as their creators wrote them, and a translation a creator gave always
// comes first (localized() in listing.ts).

import type { Locale } from '@/lib/i18n/config';
import type { Block, Inline } from '@/lib/markdown';
import type { Project } from './catalogue';
import { foreign } from './listing';

/** Translates a text, or gives it back as it is when the browser can't from that language yet. */
export type Translate = (text: string, from: Locale) => Promise<string>;

// Text readers may copy verbatim. In summaries and notes backticks are plain characters.
const KEPT = [
	/`[^`\n]+`/.source,
	String.raw`\{[^{}]*\}|<[^<>\n]+>|https?:\/\/[\x21-\x7e]+|%[\w.:<>-]+%`,
	// Files, permissions, IDs and versions, including plugins/homes/config.toml and minecraft:oak_log.
	String.raw`(?<![\w./%-])\/?(?:[\w-]+\/)*[\w-]+(?:[.:](?:[\w*-]+|<[^<>\s]+>))+(?:\/[\w-]+)*`,
	String.raw`\b(?:plugins(?:-data)?|config|assets|data|build)(?:\/[\w.-]+)+`,
	// Settings, command flags and player selectors.
	String.raw`(?<![\w-])[A-Za-z\d-]+(?:_[A-Za-z\d-]+)+|--[A-Za-z][\w-]*|@[\w-]+`,
	// Names that are also words.
	String.raw`\b(?:Calcite|Calx|Bedrock|Geyser|Floodgate|Paper|Spigot|Bukkit|Fabric|Forge|Velocity|Discord|Vault)\b`,
].join('|');
const literal = (s: string) => s.replace(/[\\^$.*+?()[\]{}|]/g, String.raw`\$&`);

/** Commands can have several words, including ordinary words like "in" in /nowhere in.
 *  Prefer the literal subcommands in the listing. Older releases and commands beyond the
 *  listing's limit can be missing, so keep uncertain arguments up to punctuation or prose. */
function commandPattern(commands: string[]): string {
	const usages = commands.flatMap((usage) => usage.split(/\s+\|\s+/));
	const prefixes = usages.flatMap((usage) => usage.match(/^\/{1,2}[\w:-]+(?:[ \t]+[\w-]+)+/)?.[0] ?? []);
	const known = [...new Set(prefixes)].sort((a, b) => b.length - a.length).map(literal);
	const command = String.raw`\/{1,2}[A-Za-z][\w-]*(?::[\w-]+)?`;
	const prose = String.raw`(?:and|or|on|in|to|for|from|with|without|after|before|then|now|when|is|are|the|a|an|can|could|will|was|were|do|does)\b`;
	const arg = String.raw`(?:<[^<>\n]+>|\[[^\]\n]+\]|(?!${prose})[\w-]+)`;
	return String.raw`(?<![\p{Script=Latin}\p{N}_/.:>}-])(?:${[...known, command].join('|')})(?![\w-]|\.[\w<])(?:[ \t]+${arg})*`;
}

/** The full plugin name goes before names like Bedrock that may be part of it. */
function kept(names: string | string[], commands: string[], from: Locale): RegExp {
	const labels = [...new Set((typeof names === 'string' ? [names] : names).filter(Boolean))].sort((a, b) => b.length - a.length).map(literal);
	const plugin = labels.length ? String.raw`(?<![\p{Script=Latin}\p{N}_])(?:${labels.join('|')})(?![\p{Script=Latin}\p{N}_]|[.:]\w)|` : '';
	// Chinese and Japanese notes often list literal options like textshadow、seethrough、visible.
	// Keep each identifier separately so the translator can localize the punctuation. Bare
	// switch values are also common here, but "on" and "off" can be ordinary English prose.
	const option = String.raw`[A-Za-z][\w-]*`;
	const options = from === 'zh' || from === 'ja'
		? String.raw`|\b${option}(?:/${option})+|\b(?:toggle|on|off)\b|\b${option}(?=[ \t]*、)|\b(?<=、[ \t]*)${option}`
		: '';
	return new RegExp(`${plugin}${commandPattern(commands)}|${KEPT}${options}`, 'gu');
}

const LETTER = /\p{L}/u;
const MARK = /\{(\/?)(\d+)\}/g;

/** Text for the translator, with a number in braces for each part that stays as it is and a pair
 *  around each that's styled or a link. `parts` are those, from 1. */
function encode(list: Inline[], keep: RegExp, parts: Inline[] = []): string {
	return list
		.map((i) => {
			if (i.t === 'text') return i.v.replace(keep, (v) => `{${parts.push({ t: 'text', v })}}`);
			const n = parts.push(i);
			return i.t === 'code' ? `{${n}}` : `{${n}}${encode(i.c, keep, parts)}{/${n}}`;
		})
		.join('');
}

/** The translated text with its parts back in, or null when one is missing, doubled, torn or emptied. */
function decode(text: string, parts: Inline[]): Inline[] | null {
	const open: { n: number; c: Inline[] }[] = [{ n: 0, c: [] }];
	const seen = new Set<number>();
	const say = (v: string) => {
		if (v) open[open.length - 1].c.push({ t: 'text', v });
	};
	let at = 0;
	for (const m of text.matchAll(MARK)) {
		say(text.slice(at, m.index));
		at = m.index + m[0].length;
		const n = Number(m[2]);
		const part = parts[n - 1];
		if (!part) return null;
		const leaf = part.t === 'text' || part.t === 'code';
		if (m[1]) {
			const done = open.pop();
			if (leaf || !done || done.n !== n || !open.length || (!done.c.length && part.c.length)) return null;
			open[open.length - 1].c.push({ ...part, c: done.c });
			continue;
		}
		if (seen.has(n)) return null;
		seen.add(n);
		if (leaf) open[open.length - 1].c.push(part);
		else open.push({ n, c: [] });
	}
	say(text.slice(at));
	return open.length === 1 && seen.size === parts.length ? open[0].c : null;
}

/** A text's translation between the spaces it had around it. */
async function words(text: string, from: Locale, translate: Translate): Promise<string> {
	const said = text.trim();
	// The fallback can leave just a list separator between two protected options.
	if (said === '、') return translate(text, from);
	const at = text.indexOf(said);
	return LETTER.test(said) ? text.slice(0, at) + (await translate(said, from)) + text.slice(at + said.length) : text;
}

/** A line's texts translated a stretch at a time, between everything that stays as written. */
async function stretches(list: Inline[], from: Locale, keep: RegExp, translate: Translate): Promise<Inline[]> {
	return Promise.all(
		list.map(async (i): Promise<Inline> => {
			if (i.t === 'code') return i;
			if (i.t !== 'text') return { ...i, c: await stretches(i.c, from, keep, translate) };
			const held = i.v.match(keep) ?? [];
			const said = await Promise.all(i.v.split(keep).map((v) => words(v, from, translate)));
			return { t: 'text', v: said.map((v, n) => v + (held[n] ?? '')).join('') };
		}),
	);
}

/** A line of text translated whole, so its words can move around its code and links, or a stretch
 *  at a time when the translator loses one of those. */
async function line(list: Inline[], from: Locale, keep: RegExp, translate: Translate): Promise<Inline[]> {
	const parts: Inline[] = [];
	const text = encode(list, keep, parts);
	if (!LETTER.test(text)) return list;
	return decode(await words(text, from, translate), parts) ?? stretches(list, from, keep, translate);
}

/** A description's blocks translated. Code blocks stay as they are. */
export async function translateBlocks(blocks: Block[], from: Locale, names: string | string[], translate: Translate, commands: string[] = []): Promise<Block[]> {
	const keep = kept(names, commands, from);
	const text = (c: Inline[]) => line(c, from, keep, translate);
	const all = (list: Block[]): Promise<Block[]> =>
		Promise.all(
			list.map(async (b): Promise<Block> => {
				switch (b.t) {
					case 'h':
					case 'p':
						return { ...b, c: await text(b.c) };
					case 'list':
						return { ...b, items: await Promise.all(b.items.map(all)) };
					case 'quote':
						return { ...b, c: await all(b.c) };
					case 'table':
						return { ...b, head: await Promise.all(b.head.map(text)), rows: await Promise.all(b.rows.map((r) => Promise.all(r.map(text)))) };
					case 'code':
					case 'directive':
						return b;
				}
			}),
		);
	return all(blocks);
}

/** A plain text translated a line at a time. */
export async function translateText(text: string, from: Locale, names: string | string[], translate: Translate, commands: string[] = []): Promise<string> {
	const keep = kept(names, commands, from);
	const flat = (c: Inline[]): string => c.map((i) => ('v' in i ? i.v : flat(i.c))).join('');
	return (await Promise.all(text.split('\n').map(async (v) => flat(await line([{ t: 'text', v }], from, keep, translate))))).join('\n');
}

/** The project with its summary translated, when that isn't in the reader's language. */
export async function translateSummary(p: Project, translate: Translate, names: string[] = [p.name]): Promise<Project> {
	const from = p.listing.from?.summary;
	if (!from) return p;
	const original = p.listing.directory.summary;
	const summary = await translateText(original, from, names.filter((name) => original.includes(name)), translate, p.listing.commands);
	return { ...p, listing: { ...p.listing, original, directory: { ...p.listing.directory, summary } } };
}

export function translateSummaries(projects: Project[], _: Locale, translate: Translate): Promise<Project[]> {
	const names = projects.map((p) => p.name);
	return Promise.all(projects.map((p) => translateSummary(p, translate, names)));
}

/** The server parses a description that needs translating, so the browser only handles its text. */
export type ProjectText = Project & { blocks?: Block[] };

/** Show the summary, description and notes together, once every part is ready. */
export async function translateProject(p: ProjectText, locale: Locale, translate: Translate, catalogue: Record<string, string> = {}): Promise<ProjectText> {
	// Plugins often name one another in setup instructions. Only build patterns for names on this page.
	const text = [p.listing.description, p.listing.directory.summary, ...p.releases.map((r) => r.notes)].join('\n');
	const names = [p.name, ...Object.values(catalogue).filter((name) => text.includes(name))];
	const releases = p.releases.map(async (r) => {
		const from = r.notes && foreign(r.notes, locale);
		return r.notes && from ? { ...r, notes: await translateText(r.notes, from, names, translate, p.listing.commands) } : r;
	});
	const from = p.listing.from?.description;
	const description = p.blocks && from ? translateBlocks(p.blocks, from, names, translate, p.listing.commands) : p.blocks;
	const [project, blocks, notes] = await Promise.all([translateSummary(p, translate, names), description, Promise.all(releases)]);
	return { ...project, ...(blocks && { blocks }), releases: notes };
}

/** The languages other than the reader's that a list's summaries are in. */
export const summarySources = (projects: Project[]): Locale[] => [...new Set(projects.flatMap((p) => p.listing.from?.summary ?? []))].sort();

/** The languages other than the reader's that a project's page has texts in. */
export function pageSources(p: Project, locale: Locale) {
	const notes = [...new Set(p.releases.flatMap((r) => (r.notes && foreign(r.notes, locale)) || []))].sort();
	const all = [...new Set([...Object.values(p.listing.from ?? {}), ...notes])].sort();
	return { all, notes };
}

interface Translator {
	translate(text: string): Promise<string>;
}
interface Pair {
	sourceLanguage: string;
	targetLanguage: string;
}
interface TranslatorApi {
	availability(pair: Pair): Promise<'unavailable' | 'downloadable' | 'downloading' | 'available'>;
	create(options: Pair & { monitor?: (m: EventTarget) => void; signal?: AbortSignal }): Promise<Translator>;
}

/** What the browser can do from one language to the reader's. */
export type State =
	| { is: 'ready' }
	/** It has to download the language, which it only does after a click. */
	| { is: 'ask'; failed?: boolean }
	/** `done` is how much of it is downloaded, from 0 to 1. */
	| { is: 'loading'; done: number };

const api = () => (globalThis as { Translator?: TranslatorApi }).Translator;
const codeOf = (l: Locale) => (l === 'nb' ? 'no' : l);
const pairOf = (from: Locale, to: Locale): Pair => ({ sourceLanguage: codeOf(from), targetLanguage: codeOf(to) });

const states = new Map<string, State>();
const asked = new Map<string, Promise<void>>();
const translators = new Map<string, Translator>();
const answers = new Map<string, Promise<string>>();
const listeners = new Set<() => void>();
let changes = 0;
const keyOf = (from: Locale, to: Locale) => `${from}>${to}`;

function set(key: string, state: State) {
	states.set(key, state);
	changes++;
	for (const l of listeners) l();
}

export function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => void listeners.delete(listener);
}

/** How many times a state has changed, which React compares to know when to look again. */
export const version = () => changes;

/** What's known so far, or undefined before the browser has answered and when it can't at all. */
export const stateOf = (from: Locale, to: Locale): State | undefined => states.get(keyOf(from, to));

/** Finds out once whether the browser can translate, and gets it ready when it has the language. */
export function look(from: Locale, to: Locale): Promise<void> {
	const key = keyOf(from, to);
	const before = asked.get(key);
	if (before) return before;
	const answer = (async () => {
		const can = await api()?.availability(pairOf(from, to)).catch(() => 'unavailable' as const);
		if (states.has(key) || !can || can === 'unavailable') return;
		if (can === 'available') await make(from, to, false);
		else set(key, { is: 'ask' });
	})();
	asked.set(key, answer);
	return answer;
}

/** Downloads a language if the browser hasn't got it, and gets the browser ready to translate from
 *  it. Call it from a click, as one click is good for one language. */
export const start = (from: Locale, to: Locale): Promise<void> => make(from, to, true);

/** How long a download may stand still, in milliseconds. Chrome waits forever when the network goes. */
const STALLED = 30_000;

async function make(from: Locale, to: Locale, clicked: boolean): Promise<void> {
	const key = keyOf(from, to);
	const browser = api();
	const now = states.get(key);
	if (!browser || now?.is === 'ready' || now?.is === 'loading') return;
	if (clicked) set(key, { is: 'loading', done: 0 });
	const stop = new AbortController();
	const stopped = new Promise<never>((_, no) => stop.signal.addEventListener('abort', () => no(stop.signal.reason)));
	const wait = () => setTimeout(() => stop.abort(), STALLED);
	let stalled = wait();
	const monitor = (m: EventTarget) =>
		m.addEventListener('downloadprogress', (e) => {
			const state = states.get(key);
			const done = (e as ProgressEvent).loaded;
			if (stop.signal.aborted || state?.is !== 'loading' || done <= state.done) return;
			clearTimeout(stalled);
			stalled = wait();
			set(key, { is: 'loading', done });
		});
	try {
		const made = await Promise.race([browser.create({ ...pairOf(from, to), monitor, signal: stop.signal }), stopped]);
		// The first text takes a second or more, so it isn't one a reader waits for.
		await Promise.race([made.translate('Hi'), stopped]);
		translators.set(key, made);
		set(key, { is: 'ready' });
	} catch {
		// Without a click behind it nobody asked for this, so the button is there and no error is.
		set(key, clicked ? { is: 'ask', failed: true } : { is: 'ask' });
	} finally {
		clearTimeout(stalled);
	}
}

/** Gets the browser ready for the store's English texts once a reader picks `to` in the language
 *  menu, as that's the click a download needs. */
export async function pick(to: Locale): Promise<void> {
	if (to === 'en') return;
	await look('en', to);
	if (stateOf('en', to)?.is === 'ask') await start('en', to);
}

const renewals = new WeakMap<Translator, Promise<Translator>>();

/** A new translator for one that has stopped working, made once however many texts it failed.
 *  Chromium ends the translators a page already has when it downloads another language. */
function renew(old: Translator, from: Locale, to: Locale): Promise<Translator> {
	const before = renewals.get(old);
	if (before) return before;
	const next = (async () => {
		// The signal ends the translator too, so it must not go off once there is one.
		const stop = new AbortController();
		const stalled = setTimeout(() => stop.abort(), STALLED);
		try {
			const made = await api()!.create({ ...pairOf(from, to), signal: stop.signal });
			translators.set(keyOf(from, to), made);
			return made;
		} finally {
			clearTimeout(stalled);
		}
	})();
	renewals.set(old, next);
	next.catch(() => renewals.delete(old));
	return next;
}

/** Translates to `to` with what the browser has ready, each text once for as long as the page is open. */
export const translateTo =
	(to: Locale): Translate =>
	(text, from) => {
		const key = keyOf(from, to);
		const translator = translators.get(key);
		if (!translator) return Promise.resolve(text);
		if (text.trim() === '、') return Promise.resolve(to === 'zh' || to === 'ja' ? text : ', ');
		const id = `${key}\n${text}`;
		const known = answers.get(id);
		if (known) return known;
		const answer = translator
			.translate(text)
			.catch(async () => (await renew(translator, from, to)).translate(text))
			.catch((error) => {
				// The page keeps its originals and offers a retry. Never cache a failed answer.
				answers.delete(id);
				throw error;
			});
		answers.set(id, answer);
		return answer;
	};
