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

// What a translator would get wrong or break: values in braces or angle brackets, addresses,
// commands, and names that are also words.
const KEPT = String.raw`\{[^{}]*\}|<[^<>\s]+>|https?:\/\/[\x21-\x7e]+|(?<![\p{Script=Latin}\p{N}_\/.:>}-])\/{1,2}[a-z][\w:-]*|\b(?:Calcite|Calx|Bedrock|Geyser|Floodgate|Paper|Spigot|Bukkit|Fabric|Forge|Velocity|Discord|Vault)\b`;
const literal = (s: string) => s.replace(/[\\^$.*+?()[\]{}|]/g, String.raw`\$&`);

/** Matches what stays as written in the texts of the plugin called `name`. */
function kept(name: string): RegExp {
	return new RegExp(name ? `${KEPT}|(?<![\\p{Script=Latin}\\p{N}])${literal(name)}(?![\\p{Script=Latin}\\p{N}])` : KEPT, 'gu');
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
export async function translateBlocks(blocks: Block[], from: Locale, name: string, translate: Translate): Promise<Block[]> {
	const keep = kept(name);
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
export async function translateText(text: string, from: Locale, name: string, translate: Translate): Promise<string> {
	const keep = kept(name);
	const flat = (c: Inline[]): string => c.map((i) => ('v' in i ? i.v : flat(i.c))).join('');
	return (await Promise.all(text.split('\n').map(async (v) => flat(await line([{ t: 'text', v }], from, keep, translate))))).join('\n');
}

/** The project with its summary translated, when that isn't in the reader's language. */
export async function translateSummary(p: Project, translate: Translate): Promise<Project> {
	const from = p.listing.from?.summary;
	if (!from) return p;
	const original = p.listing.directory.summary;
	const summary = await translateText(original, from, p.name, translate);
	return { ...p, listing: { ...p.listing, original, directory: { ...p.listing.directory, summary } } };
}

export const translateSummaries = (projects: Project[], _: Locale, translate: Translate): Promise<Project[]> => Promise.all(projects.map((p) => translateSummary(p, translate)));

/** The project with its summary and its releases' notes translated for a reader of `locale`. */
export async function translateProject(p: Project, locale: Locale, translate: Translate): Promise<Project> {
	const releases = p.releases.map(async (r) => {
		const from = r.notes && foreign(r.notes, locale);
		return r.notes && from ? { ...r, notes: await translateText(r.notes, from, p.name, translate) } : r;
	});
	return { ...(await translateSummary(p, translate)), releases: await Promise.all(releases) };
}

/** The languages other than the reader's that a list's summaries are in. */
export const summarySources = (projects: Project[]): Locale[] => [...new Set(projects.flatMap((p) => p.listing.from?.summary ?? []))].sort();

/** The languages other than the reader's that a project's page has texts in. */
export function pageSources(p: Project, locale: Locale): Locale[] {
	const notes = p.releases.flatMap((r) => (r.notes && foreign(r.notes, locale)) || []);
	return [...new Set([...Object.values(p.listing.from ?? {}), ...notes])].sort();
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
	create(options: Pair & { monitor?: (m: EventTarget) => void }): Promise<Translator>;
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

async function make(from: Locale, to: Locale, clicked: boolean): Promise<void> {
	const key = keyOf(from, to);
	const translator = api();
	const now = states.get(key);
	if (!translator || now?.is === 'ready' || now?.is === 'loading') return;
	set(key, { is: 'loading', done: 0 });
	try {
		const made = await translator.create({
			...pairOf(from, to),
			monitor: (m) =>
				m.addEventListener('downloadprogress', (e) => {
					if (states.get(key)?.is === 'loading') set(key, { is: 'loading', done: (e as ProgressEvent).loaded });
				}),
		});
		translators.set(key, made);
		set(key, { is: 'ready' });
	} catch {
		// Without a click behind it nobody asked for this, so the button is there and no error is.
		set(key, clicked ? { is: 'ask', failed: true } : { is: 'ask' });
	}
}

/** Gets the browser ready for the store's English texts once a reader picks `to` in the language
 *  menu, as that's the click a download needs. */
export async function pick(to: Locale): Promise<void> {
	if (to === 'en') return;
	await look('en', to);
	if (stateOf('en', to)?.is === 'ask') await start('en', to);
}

/** Translates to `to` with what the browser has ready, each text once for as long as the page is open. */
export const translateTo =
	(to: Locale): Translate =>
	(text, from) => {
		const key = keyOf(from, to);
		const translator = translators.get(key);
		if (!translator) return Promise.resolve(text);
		const id = `${key}\n${text}`;
		const known = answers.get(id);
		if (known) return known;
		const answer = translator.translate(text).catch(() => {
			answers.delete(id);
			return text;
		});
		answers.set(id, answer);
		return answer;
	};
