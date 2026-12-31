// What the store shows of each listing, as the directory service's public API gives it (CAL-1990):
// the signed entry, publisher and accepted credits, publication date, approved images, description,
// commands, trailer link, download count and trend. The pages render publisher text as text, never
// as HTML, link https addresses only, and show images only from https or this site.

import type { Locale } from '@/lib/i18n/config';
import { isAccount, sameAccount } from './creators';
import type { Entry } from './directory';
import { httpsUrl, imageSrc } from './safe';

/** The directory accepts these languages for listings and featured titles. The site can have more.
 *  Keep the fallback first, as in directory_featured.TITLE_LANGUAGES. */
export const DIRECTORY_LOCALES = ['en', 'zh', 'ja', 'es', 'pt', 'nb', 'sv', 'de', 'pl'] as const satisfies readonly Locale[];
export type DirectoryLocale = (typeof DIRECTORY_LOCALES)[number];

export const editorLocale = (locale: string): DirectoryLocale => DIRECTORY_LOCALES.find((l) => l === locale) ?? DIRECTORY_LOCALES[0];

export const SUMMARY_MAX = 256;
export const TAGS_MAX = 5;
/** A tag: lowercase letters, digits and hyphens, 1 to 24 bytes. */
export const TAG = /^[a-z0-9-]{1,24}$/;
/** Cap on a description's length, in characters. */
export const DESCRIPTION_MAX = 20000;
export const TRANSLATED_NAME_MAX = 256;
export type Translations = Partial<Record<Locale, Partial<Record<'name' | 'summary' | 'description', string>>>>;
export const CO_CREATORS_MAX = 8;
export const COMMANDS_MAX = 16;
/** Cap on a command's length, in characters. */
export const COMMAND_MAX = 128;
/** A plugin ID, as the directory accepts it. */
export const PLUGIN_ID = /^[a-z][a-z0-9_-]{0,63}$/;

/** The [directory] table (CAL-1927), from the entry. */
export interface DirectoryTable {
	summary: string;
	/** One of CATEGORIES, or `other` for one this site doesn't know. */
	category: string;
	tags?: string[];
	/** https only. */
	homepage?: string;
	source?: string;
	issues?: string;
}

/** A directory account, identified independently of its display name. */
export interface Account {
	provider: string;
	account_id: string;
}

/** An approved image on the directory's media host. */
export interface Image {
	url: string;
	alt: string;
	width: number;
	height: number;
	/** Where a gallery image is cropped as the banner, from 0 at its left or top edge to FOCUS_MAX. */
	focus?: number;
	/** How wide it is in pixels of its own when it's pixel art. */
	pixels?: number;
}

/** The furthest a banner's crop goes, as the directory's FOCUS_MAX. */
export const FOCUS_MAX = 100;

/** Whether `v` is a banner crop the directory takes: a whole number from 0 to FOCUS_MAX. */
export const isFocus = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= FOCUS_MAX;

/** The object-position that crops a banner at `focus`, the middle when it has none. */
export const objectPosition = (focus = FOCUS_MAX / 2) => `${focus}% ${focus}%`;

/** One release as /api/v1/listings and /api/v1/listings/<id> send it (LISTING). */
export interface ApiListing {
	id: string;
	entry: Entry;
	publisher: Account;
	/** Accepted credits for the project, sent by /api/v1/listings/<id>. */
	co_creators?: Account[];
	order: number;
	/** Its version, to when it was published in Unix seconds. */
	published: Record<string, number>;
	icon: Image | null;
	gallery: Image[];
	/** The approved trailer, a WebM file on the media host. */
	video: Image | null;
	/** The release's Markdown description: only /api/v1/listings/<id> sends it. */
	description: string | null;
	translations?: Translations;
	/** How its commands are used, each starting with `/`. */
	commands: string[];
	/** An https page with a video of the plugin. */
	trailer: string | null;
	/** Downloads of every release of the ID. */
	downloads: number;
	trend: number;
}

export interface Listing {
	id: string;
	directory: DirectoryTable;
	publisher: Account;
	icon?: Image;
	gallery: Image[];
	video?: Image;
	/** The plugin's own license as an SPDX expression. A port's is in its port table. */
	license?: string;
	description?: string;
	/** The languages of the texts above that aren't in the reader's. */
	from?: Partial<Record<'summary' | 'description', Locale>>;
	/** The summary as its creator wrote it, where the page shows a translation the browser made. */
	original?: string;
	commands?: string[];
	trailer?: string;
}

/** A featured title: the one every language falls back to, and any translations of it. */
export type FeaturedTitle = { en: string } & Partial<Record<Locale, string>>;

/** A featured list an admin sets: the shape the directory service's
 *  /api/v1/featured sends and /api/v1/admin/featured takes. */
export interface Shelf {
	title: FeaturedTitle;
	/** Approval IDs, in order. */
	items: string[];
	/** Whether the list is ranked, which numbers its entries. */
	ranked: boolean;
}

/** An event an admin sets beside the shelves, as /api/v1/featured sends it: its first and last
 *  UTC days, its art, and its entries, which the store tags with its title. */
export interface StoreEvent {
	title: FeaturedTitle;
	starts: string;
	ends: string;
	art: string | null;
	/** Plugin IDs. */
	entries: string[];
	/** In place of the featured shelves, or above them. */
	placement: 'feature' | 'strip';
}

/** A category: its ID, as listings name it, and its name in every language. */
export interface Category {
	id: string;
	name: Record<Locale, string>;
}

/** The categories a [directory] table accepts, in src/server/i18n.calx's order. */
export const CATEGORIES: Category[] = [
	{ id: 'admin', name: { en: 'Admin', zh: '管理', ja: '管理', es: 'Administración', pt: 'Administração', nb: 'Administrasjon', sv: 'Administration', de: 'Verwaltung', pl: 'Administracja', ru: 'Администрирование' } },
	{ id: 'chat', name: { en: 'Chat', zh: '聊天', ja: 'チャット', es: 'Chat', pt: 'Chat', nb: 'Chat', sv: 'Chatt', de: 'Chat', pl: 'Czat', ru: 'Чат' } },
	{ id: 'economy', name: { en: 'Economy', zh: '经济', ja: '経済', es: 'Economía', pt: 'Economia', nb: 'Økonomi', sv: 'Ekonomi', de: 'Wirtschaft', pl: 'Ekonomia', ru: 'Экономика' } },
	{ id: 'gameplay', name: { en: 'Gameplay', zh: '玩法', ja: 'ゲームプレイ', es: 'Jugabilidad', pt: 'Jogabilidade', nb: 'Spillmekanikk', sv: 'Spelmekanik', de: 'Spielmechanik', pl: 'Rozgrywka', ru: 'Игровой процесс' } },
	{ id: 'library', name: { en: 'Libraries', zh: '库', ja: 'ライブラリ', es: 'Bibliotecas', pt: 'Bibliotecas', nb: 'Biblioteker', sv: 'Bibliotek', de: 'Bibliotheken', pl: 'Biblioteki', ru: 'Библиотеки' } },
	{ id: 'minigames', name: { en: 'Minigames', zh: '小游戏', ja: 'ミニゲーム', es: 'Minijuegos', pt: 'Minijogos', nb: 'Minispill', sv: 'Minispel', de: 'Minispiele', pl: 'Minigry', ru: 'Мини-игры' } },
	{ id: 'protection', name: { en: 'Protection', zh: '保护', ja: '保護', es: 'Protección', pt: 'Proteção', nb: 'Beskyttelse', sv: 'Skydd', de: 'Schutz', pl: 'Ochrona', ru: 'Защита' } },
	{ id: 'utility', name: { en: 'Utilities', zh: '实用工具', ja: 'ユーティリティ', es: 'Utilidades', pt: 'Utilitários', nb: 'Verktøy', sv: 'Verktyg', de: 'Werkzeuge', pl: 'Narzędzia', ru: 'Утилиты' } },
	{ id: 'world', name: { en: 'World', zh: '世界', ja: 'ワールド', es: 'Mundo', pt: 'Mundo', nb: 'Verden', sv: 'Värld', de: 'Welt', pl: 'Świat', ru: 'Мир' } },
	{ id: 'other', name: { en: 'Other', zh: '其他', ja: 'その他', es: 'Otros', pt: 'Outros', nb: 'Annet', sv: 'Övrigt', de: 'Sonstiges', pl: 'Inne', ru: 'Прочее' } },
];

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
const count = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0;
const integer = (v: unknown): number => (typeof v === 'number' && Number.isSafeInteger(v) ? v : 0);
const isCommand = (c: unknown): c is string => typeof c === 'string' && c.startsWith('/') && [...c].length <= COMMAND_MAX;

export function translationsOf(value: unknown): Translations {
	const translations: Translations = {};
	if (!isObject(value)) return translations;
	for (const locale of DIRECTORY_LOCALES) {
		const fields = value[locale];
		if (!isObject(fields)) continue;
		const name = text(fields.name)?.trim();
		const summary = text(fields.summary)?.trim();
		const description = text(fields.description);
		if (name || summary || description?.trim()) {
			translations[locale] = { ...(name ? { name } : {}), ...(summary ? { summary } : {}), ...(description?.trim() ? { description } : {}) };
		}
	}
	return translations;
}

/** An image the service sent, or null when it isn't one a page may show. */
export function imageOf(v: unknown): Image | null {
	if (!isObject(v) || !count(v.width) || !count(v.height)) return null;
	const url = imageSrc(text(v.url) ?? null);
	return url ? { url, alt: text(v.alt) ?? '', width: v.width, height: v.height, ...(isFocus(v.focus) ? { focus: v.focus } : {}), ...(count(v.pixels) ? { pixels: v.pixels } : {}) } : null;
}

function coCreatorsOf(value: unknown, publisher: Account): Account[] {
	const creators: Account[] = [];
	if (!Array.isArray(value)) return creators;
	for (const item of value) {
		if (!isObject(item)) continue;
		const provider = text(item.provider);
		const account_id = text(item.account_id);
		if (!provider || !account_id || !isAccount(provider, account_id)) continue;
		const account = { provider, account_id };
		if (sameAccount(publisher, account) || creators.some((a) => sameAccount(a, account))) continue;
		creators.push(account);
		if (creators.length === CO_CREATORS_MAX) break;
	}
	return creators;
}

/** A LISTING from the service, or null when it is malformed. Only what the pages read is checked;
 *  the entry itself the directory signed after checking it against entry-v1.schema.json. */
export function apiListingOf(v: unknown): ApiListing | null {
	if (!isObject(v) || !isObject(v.entry) || !isObject(v.publisher) || !isObject(v.published)) return null;
	const id = text(v.id);
	const e = v.entry;
	if (!id || !PLUGIN_ID.test(id) || !isObject(e.approval) || e.approval.id !== id || typeof e.approval.version !== 'string') return null;
	if (typeof e.name !== 'string' || typeof e.summary !== 'string' || typeof e.category !== 'string') return null;
	if (!isObject(e.targets) || !Array.isArray(e.capabilities) || !Array.isArray(e.compatibility)) return null;
	const provider = text(v.publisher.provider);
	const account = text(v.publisher.account_id);
	if (!provider || !account) return null;
	const publisher = { provider, account_id: account };
	const coCreators = coCreatorsOf(v.co_creators, publisher);
	const published: Record<string, number> = {};
	for (const [version, at] of Object.entries(v.published)) if (count(at)) published[version] = at;
	return {
		id,
		entry: e as unknown as Entry,
		publisher,
		...(coCreators.length ? { co_creators: coCreators } : {}),
		order: typeof v.order === 'number' ? v.order : 0,
		published,
		icon: imageOf(v.icon),
		gallery: Array.isArray(v.gallery) ? v.gallery.map(imageOf).filter((g): g is Image => g !== null) : [],
		video: imageOf(v.video),
		description: text(v.description) ?? null,
		translations: translationsOf(v.translations),
		commands: Array.isArray(v.commands) ? [...new Set(v.commands.filter(isCommand))].slice(0, COMMANDS_MAX) : [],
		trailer: httpsUrl(text(v.trailer)),
		downloads: Math.max(0, integer(v.downloads)),
		trend: integer(v.trend),
	};
}

function titleOf(value: unknown): FeaturedTitle | null {
	const en = isObject(value) && text(value.en);
	if (!isObject(value) || !en) return null;
	return { en, ...Object.fromEntries(DIRECTORY_LOCALES.flatMap((l) => (l !== 'en' && text(value[l]) ? [[l, value[l]]] : []))) };
}

/** A shelf from the service, or null when it is malformed. */
export function shelfOf(v: unknown): Shelf | null {
	if (!isObject(v) || !Array.isArray(v.items)) return null;
	const title = titleOf(v.title);
	if (!title) return null;
	return {
		title,
		items: v.items.filter((i): i is string => typeof i === 'string'),
		ranked: v.ranked === true,
	};
}

/** A UTC day as `YYYY-MM-DD`. */
export const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** Whether `s` is a day of the calendar as `YYYY-MM-DD`, so not 2026-02-31. */
export const isDay = (s: string) => DAY.test(s) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);

export function eventOf(v: unknown): StoreEvent | null {
	if (!isObject(v) || !Array.isArray(v.entries)) return null;
	const title = titleOf(v.title);
	const starts = text(v.starts) ?? '';
	const ends = text(v.ends) ?? '';
	if (v.placement !== 'feature' && v.placement !== 'strip') return null;
	if (!isDay(starts) || !isDay(ends) || ends < starts || !title) return null;
	return {
		title,
		starts,
		ends,
		art: imageSrc(text(v.art) ?? null),
		entries: v.entries.filter((i): i is string => typeof i === 'string'),
		placement: v.placement,
	};
}

// Words that are common in one language, for telling which one a text is in.
const COMMON = {
	en: 'the and of to a an in is are for with on your you that it its by from or as be this can not at when without into each',
	es: 'el la los las de del y en un una con para por que se tu tus su sus al es sin cuando cada desde o sobre',
	pt: 'o os a as de da do das dos e em um uma com para por que se seu sua ao é sem não quando cada no na nos nas ou',
	nb: 'og i på til av en et ett som er med for du din ditt dine deg den det de kan ikke å når fra eller uten hver ved',
	sv: 'och i på till av en ett som är med för du din ditt dina dig den det de kan inte att när från eller utan varje vid',
	de: 'der die das und in ein eine einen mit für von zu den dem ist sind auf du dein deine nicht wenn im aus oder ohne jeder bei',
	pl: 'i w we na z ze do się nie jest są dla przez oraz że od po twój kiedy gdy lub jak to bez każdy a o',
	ru: 'и в на из к за по во не для что как при если или от это вы все без можно чтобы когда ваш только',
};
type Lettered = keyof typeof COMMON;
const COMMON_WORDS = (Object.keys(COMMON) as Lettered[]).map((l) => [l, new Set(COMMON[l].split(' '))] as const);

/** The language of a text that doesn't say, leaving out its code and addresses: Chinese or Japanese
 *  when it has more of their characters than words in other scripts, else the one it has clearly
 *  the most common words of, else English. */
export function sourceOf(text: string): Locale {
	const said = text.replace(/```[\s\S]*?(?:```|$)|`[^`\n]*`|https?:\/\/[\x21-\x7e]+/g, ' ');
	const characters = said.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu)?.length ?? 0;
	const words = said.toLowerCase().match(/[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]+/gu) ?? [];
	if (characters > words.length) return /[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(said) ? 'ja' : 'zh';
	const [first, second] = COMMON_WORDS.map(([locale, common]) => ({ locale, n: words.filter((w) => common.has(w)).length })).sort((x, y) => y.n - x.n);
	return first.n > second.n + 1 ? first.locale : 'en';
}

/** The language of a text for a reader who has another, or undefined when it's in theirs or has no words. */
export function foreign(text: string, locale: Locale): Locale | undefined {
	const from = sourceOf(text);
	return from !== locale && /\p{L}/u.test(text) ? from : undefined;
}

/** A creator's text, and the language it's in when that isn't the reader's. */
export interface Written {
	text: string;
	from?: Locale;
}

/** A field for a reader of `locale`: its translation, else the default when that's in their
 *  language, else the creator's English one, else the default. */
export function localized(l: ApiListing, field: 'name' | 'summary', locale: Locale): Written;
export function localized(l: ApiListing, field: 'description', locale: Locale): Written | null;
export function localized(l: ApiListing, field: 'name' | 'summary' | 'description', locale: Locale): Written | null {
	const own = l.translations?.[locale]?.[field];
	if (own) return { text: own };
	const given = field === 'description' ? l.description : l.entry[field];
	const en = l.translations?.en?.[field];
	if (en && (!given || sourceOf(given) !== locale)) return { text: en, from: 'en' };
	if (given === null) return null;
	const from = foreign(given, locale);
	return { text: given, ...(from ? { from } : {}) };
}

const linkOf = (v: unknown) => httpsUrl(text(v)) ?? undefined;

/** What a project's page shows from its newest release. */
export function listingOf(l: ApiListing, locale: Locale = 'en'): Listing {
	const e = l.entry;
	const summary = localized(l, 'summary', locale);
	const description = localized(l, 'description', locale);
	const from = { ...(summary.from ? { summary: summary.from } : {}), ...(description?.from ? { description: description.from } : {}) };
	const links = isObject(e.links) ? e.links : {};
	const tags = Array.isArray(e.tags) ? e.tags.filter((t): t is string => typeof t === 'string') : [];
	return {
		id: l.id,
		directory: {
			summary: summary.text,
			category: CATEGORIES.some((c) => c.id === e.category) ? e.category : 'other',
			...(tags.length ? { tags } : {}),
			...(linkOf(links.homepage) ? { homepage: linkOf(links.homepage) } : {}),
			...(linkOf(links.source) ? { source: linkOf(links.source) } : {}),
			...(linkOf(links.issues) ? { issues: linkOf(links.issues) } : {}),
		},
		publisher: l.publisher,
		...(l.icon ? { icon: l.icon } : {}),
		gallery: l.gallery,
		...(l.video ? { video: l.video } : {}),
		...(e.license ? { license: e.license } : {}),
		...(description?.text ? { description: description.text } : {}),
		...(from.summary || from.description ? { from } : {}),
		...(l.commands.length ? { commands: l.commands } : {}),
		...(l.trailer ? { trailer: l.trailer } : {}),
	};
}
