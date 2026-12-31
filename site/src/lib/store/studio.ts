// The creator pages' side of the directory service (CAL-1931): a publisher's own uploads and
// listing media, their draft listings and profile (CAL-2248), and what the pages work out from
// them. A listing's text is the [directory] table of plugin.toml in each bundle (CAL-1927), so a
// draft listing stays a draft until its table goes into a bundle. Everything a publisher or the
// server wrote stays text.

import { api, ApiError, type ReviewState, type Route } from './admin';
import type { Entry } from './directory';
import { COMMAND_MAX, COMMANDS_MAX, DESCRIPTION_MAX, DIRECTORY_LOCALES, FOCUS_MAX, SUMMARY_MAX, TAG, TAGS_MAX, translationsOf, type DirectoryLocale, type Translations } from './listing';
import { directoryText, hasHidden, imageSrc } from './safe';

/** One of the signed-in publisher's uploads, as GET /api/v1/uploads sends it. */
export interface Upload {
	id: string;
	version: string;
	sha256: string;
	state: ReviewState;
	feedback: string | null;
	size: number;
	route: Route;
	/** The draft index entry, unsigned until approval. */
	entry: Omit<Entry, 'signature'>;
	staged_at: number;
	decided_at: number | null;
	published_at: number | null;
	revoked_at: number | null;
	/** The release notes and Git tag sent with it, or null. */
	release_notes: string | null;
	tag: string | null;
	revoked_reason: string | null;
	/** Whether it was taken down rather than revoked. */
	taken_down: boolean;
	/** Whether its owner took it out of the store, rather than an admin. */
	by_creator: boolean;
	/** Whether another account owns its plugin now, as after a hand-over. */
	another_owns: boolean;
	/** Whether the publisher uploaded it, rather than the account that owned its plugin before. */
	own_upload: boolean;
}

/** What POST /api/v1/uploads answers: the upload staged for review. */
export interface Staged {
	id: string;
	version: string;
	sha256: string;
	state: ReviewState;
}

const enc = encodeURIComponent;

/** Every upload of the signed-in publisher, following the pages to the end. */
export async function uploads(): Promise<Upload[]> {
	const out: Upload[] = [];
	let after: string | null = '';
	for (let page = 0; after !== null && page < 100; page++) {
		const q: string = after ? `?after=${enc(after)}&limit=100` : '?limit=100';
		const r: { uploads: Upload[]; next: string | null } = await api('GET', `/uploads${q}`);
		out.push(...r.uploads);
		after = r.next;
	}
	return out;
}

/** What a publisher can send with a bundle. */
export interface Said {
	notes?: string;
	tag?: string;
}

export function uploadPath({ notes, tag }: Said = {}): string {
	const q = new URLSearchParams();
	if (notes?.trim()) q.set('notes', notes.trim());
	if (tag?.trim()) q.set('tag', tag.trim());
	const query = q.toString();
	return query ? `/uploads?${query}` : '/uploads';
}

export const uploadBundle = (token: string, file: Blob, said: Said = {}) => api<{ upload: Staged }>('POST', uploadPath(said), token, file).then((r) => r.upload);

/** Takes an upload back from review. What it said stays as a draft when there's no other. */
export const withdrawUpload = (token: string, sha256: string) => api<{ withdrawn: true }>('DELETE', `/uploads/${enc(sha256)}`, token).then(() => undefined);

/** What taking a release out of the store does, or the whole plugin. */
export interface Removal {
	versions: string[];
	/** The versions in review that are withdrawn with the whole plugin. */
	uploads: string[];
	/** The plugins that need it and can use no version that's left. */
	needed_by: { id: string; name: string }[];
	/** The version the store offers then. */
	offered: string | null;
	/** False when it's done, and the store's index doesn't show it yet. */
	served?: false;
}

const removalPath = (id: string, sha256?: string) => (sha256 ? `/ids/${enc(id)}/removal/${enc(sha256)}` : `/ids/${enc(id)}/removal`);

/** What `takeOut` would do. */
export const removalOf = (id: string, sha256?: string) => api<{ removal: Removal }>('GET', removalPath(id, sha256)).then((r) => r.removal);

/** Takes a release out of the store for good, or without one the whole plugin. */
export const takeOut = (token: string, id: string, sha256?: string) => api<{ removal: Removal }>('POST', removalPath(id, sha256), token).then((r) => r.removal);

export type MediaKind = 'icon' | 'gallery' | 'trailer';
export type MediaState = 'pending' | 'approved' | 'rejected';

/** A listing's media file, as GET /api/v1/ids/<id>/media sends it to the ID's owner. */
export interface MediaItem {
	id: string;
	sha256: string;
	kind: MediaKind;
	type: string;
	width: number;
	height: number;
	/** How wide it is in pixels of its own when it's pixel art. */
	pixels?: number | null;
	size: number;
	alt: string;
	position: number;
	/** Where it's cropped as the banner, from 0 to FOCUS_MAX. */
	focus: number;
	state: MediaState;
	reason: string | null;
	/** Where it's served: the public file once approved, a private preview while pending. */
	url: string | null;
}

/** The most gallery images a listing has, and the longest alt text, in characters. */
export const GALLERY_IMAGES = 8;
export const ALT_MAX = 200;
export const MEDIA_TYPES = 'image/png,image/jpeg';

/** A trailer the directory takes: a WebM file of at most 50 MiB and 60 seconds, its frame at most
 *  1920 by 1080 either way up. */
export const TRAILER_TYPE = 'video/webm';
export const TRAILER_MB = 50;
export const TRAILER_SECONDS = 60;
export const TRAILER_FRAME = { long: 1920, short: 1080 } as const;

export const mediaOf = (id: string) => api<{ id: string; media: MediaItem[] }>('GET', `/ids/${enc(id)}/media`).then((r) => r.media);
export const uploadMedia = (token: string, id: string, kind: MediaKind, alt: string, file: Blob) =>
	api<{ media: MediaItem }>('POST', `/ids/${enc(id)}/media?kind=${kind}&alt=${enc(alt)}`, token, file).then((r) => r.media);
export const orderGallery = (token: string, id: string, gallery: string[]) => api<{ changed: true }>('PUT', `/ids/${enc(id)}/media`, token, { gallery });
export const removeMedia = (token: string, id: string, sha256: string) => api<{ changed: true }>('DELETE', `/ids/${enc(id)}/media/${enc(sha256)}`, token);
export const setFocus = (token: string, id: string, sha256: string, focus: number) =>
	api<{ changed: true }>('PUT', `/ids/${enc(id)}/media/${enc(sha256)}`, token, { focus });

/** Saves the banner crop of image `sha256`, then passes it to `saved`. A refusal throws first, so the
 *  crop stays unsaved. */
export async function saveCrop(token: string, id: string, sha256: string, focus: number, saved: (focus: number) => void): Promise<void> {
	await setFocus(token, id, sha256, focus);
	saved(focus);
}

export async function runCropSave(run: (action: () => Promise<void>) => Promise<boolean>, save: () => Promise<void>, reload: () => Promise<void>) {
	const result: { state: 'busy' | 'failed' | 'saved' } = { state: 'busy' };
	await run(async () => {
		result.state = 'failed';
		await save();
		result.state = 'saved';
		await reload();
	});
	return result.state;
}

/** A media address the service gave, as an <img> may load it. */
export const mediaSrc = imageSrc;

/** The gallery in its order, without what was rejected. */
export function galleryOf(media: MediaItem[]): MediaItem[] {
	return media.filter((m) => m.kind === 'gallery' && m.state !== 'rejected').sort((a, b) => a.position - b.position);
}

function nextOf(media: MediaItem[], kind: MediaKind): MediaItem | null {
	const of = media.filter((m) => m.kind === kind);
	return of.find((m) => m.state === 'pending') ?? of.find((m) => m.state === 'approved') ?? null;
}

/** The icon a listing shows next: a pending one over the approved one it replaces. */
export const iconOf = (media: MediaItem[]) => nextOf(media, 'icon');

/** The trailer a listing plays next, the same way. */
export const trailerOf = (media: MediaItem[]) => nextOf(media, 'trailer');

export type TrailerProblem = 'type' | 'size' | 'length' | 'frame';

/** Why the directory would refuse `file` as a trailer, by its type and size and, once the browser
 *  has read them, its length and frame; null when it wouldn't. A length the browser can't tell is
 *  left to the directory. */
export function trailerProblem(
	file: { type: string; name: string; size: number },
	read?: { duration: number; width: number; height: number },
): TrailerProblem | null {
	const webm = file.type === TRAILER_TYPE || (file.type === '' && file.name.toLowerCase().endsWith('.webm'));
	if (!webm) return 'type';
	if (file.size > TRAILER_MB * 1024 * 1024) return 'size';
	if (!read) return null;
	if (Number.isFinite(read.duration) && read.duration > TRAILER_SECONDS) return 'length';
	const long = Math.max(read.width, read.height);
	const short = Math.min(read.width, read.height);
	if (long > TRAILER_FRAME.long || short > TRAILER_FRAME.short) return 'frame';
	return null;
}

/** The gallery's SHA-256s with the one at `from` moved to `to`. */
export function moveGallery(gallery: MediaItem[], from: number, to: number): string[] {
	const order = gallery.map((m) => m.sha256);
	if (from < 0 || from >= order.length || to < 0 || to >= order.length) return order;
	const [item] = order.splice(from, 1);
	order.splice(to, 0, item);
	return order;
}

export const moved = (gallery: MediaItem[], from: number, by: -1 | 1) => moveGallery(gallery, from, from + by);

/** The side a 2:1 banner frame cuts from a `width` by `height` image: x when it's wider, y when
 *  it's taller, or null when it fits. */
export function cropAxis(width: number, height: number): 'x' | 'y' | null {
	const aspect = width / height;
	if (Math.abs(aspect - 2) < 0.01) return null;
	return aspect > 2 ? 'x' : 'y';
}

/** The crop after dragging the banner `delta` pixels from `start`, with `extra` pixels of the
 *  image outside the frame. */
export function dragged(start: number, delta: number, extra: number): number {
	return Math.round(Math.min(FOCUS_MAX, Math.max(0, start - (FOCUS_MAX * delta) / extra)));
}

// Projects: a publisher's uploads by ID, with their drafts.

export const STATUSES = ['live', 'review', 'approved', 'rejected', 'revoked', 'taken_out', 'draft'] as const;
export type ProjectStatus = (typeof STATUSES)[number];

export interface StudioProject {
	id: string;
	name: string;
	port: boolean;
	status: ProjectStatus;
	/** Newest first. */
	releases: Upload[];
	/** The release the store serves, if one is. */
	live: Upload | null;
	draft: ListedDraft | null;
	/** When anything last happened to it, in Unix seconds. */
	touched: number;
}

/** Whether another account owns `p` now: what they uploaded or drafted of it is history. */
export const ownedByAnother = (p: StudioProject) => p.releases.some((u) => u.another_owns) || Boolean(p.draft?.another_owns);

/** Whether the signed-in account may read `p`'s media: only its owner may, from its first approval on. */
export const readsMedia = (p: StudioProject) => p.releases.some((u) => u.state === 'approved') && !ownedByAnother(p);

const isLive = (u: Upload) => u.state === 'approved' && u.published_at !== null && u.revoked_at === null;

function statusOf(releases: Upload[], live: Upload | null): ProjectStatus {
	if (releases.some((u) => u.state === 'pending')) return 'review';
	if (live) return 'live';
	const latest = releases[0];
	if (latest.state === 'rejected') return 'rejected';
	if (latest.revoked_at === null) return 'approved';
	return latest.by_creator ? 'taken_out' : 'revoked';
}

const lastTime = (u: Upload) => Math.max(u.staged_at, u.decided_at ?? 0, u.published_at ?? 0, u.revoked_at ?? 0);

/** The projects the uploads and drafts make, the most recently touched first. */
export function projectsOf(list: Upload[], drafts: ListedDraft[]): StudioProject[] {
	const byId = new Map<string, Upload[]>();
	for (const u of list) byId.set(u.id, [...(byId.get(u.id) ?? []), u]);
	const draftOf = new Map(drafts.map((d) => [d.id, d]));
	const out: StudioProject[] = [];
	for (const [id, ups] of byId) {
		const releases = [...ups].sort((a, b) => b.staged_at - a.staged_at || a.sha256.localeCompare(b.sha256));
		const live = releases.find(isLive) ?? null;
		const draft = draftOf.get(id) ?? null;
		const shown = live ?? releases[0];
		out.push({
			id,
			name: shown.entry.name || draft?.name || id,
			port: !!shown.entry.port,
			status: statusOf(releases, live),
			releases,
			live,
			draft,
			touched: Math.max(...releases.map(lastTime), draft ? Math.floor(draft.updated / 1000) : 0),
		});
	}
	for (const d of drafts) {
		if (byId.has(d.id)) continue;
		out.push({ id: d.id, name: d.name || d.id, port: d.port, status: 'draft', releases: [], live: null, draft: d, touched: Math.floor(d.updated / 1000) });
	}
	return out.sort((a, b) => b.touched - a.touched || a.id.localeCompare(b.id));
}

/** What to call project `id` among its owner's: its name, and its ID as well when another has the same name. */
export function labelOf(id: string, projects: StudioProject[]): string {
	const name = directoryText(projects.find((p) => p.id === id)?.name ?? id);
	return projects.some((p) => p.id !== id && directoryText(p.name) === name) ? `${name} (${id})` : name;
}

// Draft listings.

/** What plugin.toml's [directory] table and [directory.port] take, as the draft form edits them. */
export interface Draft {
	/** The plugin ID: plugin.toml's `id`, and the approval ID once approved. */
	id: string;
	name: string;
	port: boolean;
	category: string;
	summary: string;
	tags: string[];
	source: string;
	homepage: string;
	issues: string;
	license: string;
	/** Markdown, written to description_file. */
	description: string;
	translations: Translations;
	/** How the plugin's commands are used, each from `/`. */
	commands: string[];
	trailer: string;
	calcite: string;
	upstream: string;
	projectPage: string;
	authors: string[];
	/** Who maintains the port. A draft kept before CAL-2782, or over MCP, may name no one. */
	maintainers: string[];
	permission: string;
	/** The revision the directory has, or 0 before it's saved. */
	revision: number;
	/** When it was last saved, in milliseconds. */
	updated: number;
	/** Whether another account owns its plugin now. */
	another_owns: boolean;
}

/** A draft as the list of them has it, without the texts that can be long. */
export type ListedDraft = Omit<Draft, 'description' | 'translations'>;

export const emptyDraft = (): Draft => ({
	id: '',
	name: '',
	port: false,
	category: '',
	summary: '',
	tags: [],
	source: '',
	homepage: '',
	issues: '',
	license: '',
	description: '',
	translations: {},
	commands: [],
	trailer: '',
	calcite: '',
	upstream: '',
	projectPage: '',
	authors: [],
	maintainers: [],
	permission: '',
	revision: 0,
	updated: 0,
	another_owns: false,
});

/** A plugin ID: 1 to 64 lowercase letters, digits, `_` and `-`, from a letter. */
export const PLUGIN_ID = /^[a-z][a-z0-9_-]{0,63}$/;
/** Plugin IDs reserved by the server or the store's routes under /plugins/<id>. */
export const RESERVED_IDS = new Set(['minecraft', 'calcite', 'admin', 'creators', 'opengraph-image', 'plugins', 'ports', 'studio']);
/** The longest text plugin.toml gives a listing, and the longest name and link. */
export const TEXT_MAX = 256;
export const NAME_MAX = 100;
export const DESCRIPTION_FILE = 'assets/description.md';
export const TRANSLATIONS_FILE = 'assets/translations.json';
/** The Minecraft version this Calcite serves, and its protocol. */
export const MINECRAFT = { version: '26.4.1', protocol: 779 } as const;

/** A comma-separated list as its distinct, trimmed items. */
export const listOf = (text: string) => [...new Set(text.split(',').map((t) => t.trim()).filter(Boolean))];
/** `d` with a port that names no maintainers maintained by `publisher`, as the form starts out. */
export const maintained = (d: Draft, publisher: string): Draft => (d.port && !d.maintainers.length ? { ...d, maintainers: listOf(publisher) } : d);
/** The name a port's maintainers start with: the publisher's own, else their login. It's one name, so without commas. */
export const publisherName = (name: string, login?: string | null) => (name || login || '').replace(/\s*,\s*/g, ' ').trim();
/** Text, one item a line, as its distinct, trimmed lines. */
export const linesOf = (text: string) => [...new Set(text.split('\n').map((t) => t.trim()).filter(Boolean))];

/** A form's edits since it was saved: each step's value, the last one shown, and the field it changed. */
export interface Edits<T> {
	saved: T;
	steps: { value: T; field: string | null }[];
}
export const EDITS_MAX = 100;
export const editsOf = <T>(saved: T): Edits<T> => ({ saved, steps: [{ value: saved, field: null }] });
export const currentOf = <T>(e: Edits<T>): T => e.steps[e.steps.length - 1].value;
export const canUndo = <T>(e: Edits<T>) => e.steps.length > 1;
export const isDirty = <T>(e: Edits<T>) => JSON.stringify(currentOf(e)) !== JSON.stringify(e.saved);
/** `e` with `value`: typing on in the field the last step changed stays that one step. */
export function withEdit<T>(e: Edits<T>, field: string, value: T): Edits<T> {
	const same = canUndo(e) && e.steps[e.steps.length - 1].field === field;
	return { ...e, steps: [...(same ? e.steps.slice(0, -1) : e.steps), { value, field }].slice(-EDITS_MAX) };
}
export const undoEdit = <T>(e: Edits<T>): Edits<T> => (canUndo(e) ? { ...e, steps: e.steps.slice(0, -1) } : e);
/** Back to the saved value, as one more step, so Undo brings the edits back. */
export const revertEdits = <T>(e: Edits<T>): Edits<T> => (isDirty(e) ? { ...e, steps: [...e.steps, { value: e.saved, field: null }].slice(-EDITS_MAX) } : e);

/** The longest link the directory takes, in bytes. */
export const LINK_MAX = 256;
const LINK_PATH = /^(?:[A-Za-z0-9\-._~!$&'()*+,;=:@/]|%[0-9A-Fa-f]{2})*$/;

/** A link as the directory's `link_problem` takes one: https, a domain name of letters, digits
 *  and `-` with no port or user, and a path of link characters, each `%` before two hex digits,
 *  with no query or fragment. */
export function isLink(s: string): boolean {
	if (new TextEncoder().encode(s).length > LINK_MAX || !s.startsWith('https://')) return false;
	const rest = s.slice(8);
	const slash = rest.indexOf('/');
	const labels = (slash < 0 ? rest : rest.slice(0, slash)).split('.');
	if (labels.length < 2 || labels.some((l) => !/^[A-Za-z0-9-]+$/.test(l))) return false;
	return LINK_PATH.test(slash < 0 ? '' : rest.slice(slash));
}

/** A link to a page, as the directory's `page_link_problem` takes a trailer or a port's project
 *  page: a link with a path, and not a download. */
export const isPageLink = (s: string) => isLink(s) && s.slice(8).includes('/') && !/\.(jar|zip)$/i.test(s);

/** A license as the directory's `license_problem` takes one: an SPDX expression such as `MIT` or
 *  `(Apache-2.0 OR MIT) AND BSD-3-Clause`. */
export function isLicense(s: string): boolean {
	// `l` a license, `x` one that can also be the exception after WITH, `&` AND or OR
	const kinds = (s.match(/[()]|[^ ()]+/g) ?? []).map((t) => {
		if (t === '(' || t === ')') return t;
		if (t === 'AND' || t === 'OR') return '&';
		if (t === 'WITH') return 'W';
		const id = /^(?:DocumentRef-(.+):LicenseRef-(.+)|LicenseRef-(.*)|(.+?)(\+?))$/.exec(t);
		const names = id?.slice(1, 5).filter((n) => n !== undefined) ?? [''];
		if (names.some((n) => !/^[.-]*[A-Za-z0-9][A-Za-z0-9.-]*$/.test(n))) return '?';
		return t.includes(':') || t.endsWith('+') ? 'l' : 'x';
	});
	let left = kinds.join('').replace(/[lx]Wx/g, 'l').replace(/x/g, 'l');
	for (let before = ''; before !== left; ) {
		before = left;
		left = left.replace(/\(l\)|l&l/g, 'l');
	}
	return left === 'l';
}

export type DraftField = 'id' | 'name' | 'category' | 'summary' | 'tags' | 'source' | 'homepage' | 'issues' | 'license' | 'calcite' | 'upstream' | 'projectPage' | 'permission' | 'description' | 'commands' | 'trailer' | 'authors' | 'maintainers';
/** What's wrong with a field, or with its translation into `locale`. */
export type DraftProblem = { field: DraftField; kind: 'required' | 'format' | 'long' | 'taken' | 'tags' | 'commands' | 'link' | 'license' | 'hidden'; max?: number; locale?: DirectoryLocale };

const chars = (s: string) => [...s].length;

/** What stops the directory keeping a draft or a bundle using its [directory] table, field by field.
 *  `taken` are IDs already in use. */
export function draftProblems(d: Draft, categories: string[], taken: string[] = []): DraftProblem[] {
	const out: DraftProblem[] = [];
	if (!d.id) out.push({ field: 'id', kind: 'required' });
	else if (!PLUGIN_ID.test(d.id) || RESERVED_IDS.has(d.id)) out.push({ field: 'id', kind: 'format' });
	else if (taken.includes(d.id)) out.push({ field: 'id', kind: 'taken' });
	if (!d.name.trim()) out.push({ field: 'name', kind: 'required' });
	else if (chars(d.name) > NAME_MAX) out.push({ field: 'name', kind: 'long', max: NAME_MAX });
	if (!categories.includes(d.category)) out.push({ field: 'category', kind: 'required' });
	if (!d.summary.trim()) out.push({ field: 'summary', kind: 'required' });
	else if (chars(d.summary) > SUMMARY_MAX) out.push({ field: 'summary', kind: 'long', max: SUMMARY_MAX });
	if (d.tags.length > TAGS_MAX) out.push({ field: 'tags', kind: 'tags', max: TAGS_MAX });
	else if (d.tags.some((t) => !TAG.test(t))) out.push({ field: 'tags', kind: 'format' });
	for (const field of ['source', 'homepage', 'issues'] as const) {
		if (d[field].trim() && !isLink(d[field].trim())) out.push({ field, kind: 'link' });
	}
	if (chars(d.license) > TEXT_MAX) out.push({ field: 'license', kind: 'long', max: TEXT_MAX });
	else if (d.license.trim() && !hasHidden(d.license.trim()) && !isLicense(d.license.trim())) out.push({ field: 'license', kind: 'license' });
	if (chars(d.description) > DESCRIPTION_MAX) out.push({ field: 'description', kind: 'long', max: DESCRIPTION_MAX });
	if (d.commands.length > COMMANDS_MAX) out.push({ field: 'commands', kind: 'commands', max: COMMANDS_MAX });
	else if (d.commands.some((c) => !c.startsWith('/') || c.startsWith('/ ') || chars(c) > COMMAND_MAX)) out.push({ field: 'commands', kind: 'format' });
	if (d.trailer.trim() && !isPageLink(d.trailer.trim())) out.push({ field: 'trailer', kind: 'link' });
	if (!/^\d+\.\d+\.\d+$/.test(d.calcite)) out.push({ field: 'calcite', kind: d.calcite ? 'format' : 'required' });
	if (d.port) {
		if (!d.authors.length) out.push({ field: 'authors', kind: 'required' });
		if (!d.maintainers.length) out.push({ field: 'maintainers', kind: 'required' });
		if (!d.upstream.trim()) out.push({ field: 'upstream', kind: 'required' });
		if (!d.projectPage.trim()) out.push({ field: 'projectPage', kind: 'required' });
		else if (!isPageLink(d.projectPage.trim())) out.push({ field: 'projectPage', kind: 'link' });
		if (!d.permission.trim()) out.push({ field: 'permission', kind: 'required' });
	}
	const authors = d.authors.join(', ');
	const maintainers = d.maintainers.join(', ');
	for (const [field, value] of [['authors', authors], ['maintainers', maintainers], ['upstream', d.upstream], ['permission', d.permission]] as const) {
		if (chars(value) > TEXT_MAX) out.push({ field, kind: 'long', max: TEXT_MAX });
	}
	for (const field of ['name', 'summary', 'license', 'upstream', 'permission'] as const) {
		if (hasHidden(d[field].trim())) out.push({ field, kind: 'hidden' });
	}
	if (hasHidden(authors)) out.push({ field: 'authors', kind: 'hidden' });
	if (hasHidden(maintainers)) out.push({ field: 'maintainers', kind: 'hidden' });
	if (hasHidden(d.description, true)) out.push({ field: 'description', kind: 'hidden' });
	if (d.commands.some((c) => hasHidden(c))) out.push({ field: 'commands', kind: 'hidden' });
	const translated = translationsOf(d.translations);
	for (const locale of DIRECTORY_LOCALES) {
		for (const field of ['name', 'summary', 'description'] as const) {
			if (hasHidden(translated[locale]?.[field] ?? '', field === 'description')) out.push({ field, kind: 'hidden', locale });
		}
	}
	return out;
}

/** A TOML basic string. */
export function tomlString(s: string): string {
	let out = '"';
	for (const c of s) {
		const n = c.codePointAt(0) ?? 0;
		if (c === '"' || c === '\\') out += `\\${c}`;
		else if (c === '\n') out += '\\n';
		else if (c === '\t') out += '\\t';
		else if (n < 0x20 || n === 0x7f) out += `\\u${n.toString(16).padStart(4, '0')}`;
		else out += c;
	}
	return `${out}"`;
}

const tomlList = (items: string[]) => `[${items.map(tomlString).join(', ')}]`;

/** The draft as plugin.toml's [directory] table, to paste into the plugin's plugin.toml. */
export function directoryToml(d: Draft): string {
	const lines = ['[directory]', `summary = ${tomlString(d.summary.trim())}`, `category = ${tomlString(d.category)}`];
	if (d.tags.length) lines.push(`tags = ${tomlList(d.tags)}`);
	for (const key of ['homepage', 'source', 'issues', 'license'] as const) {
		if (d[key].trim()) lines.push(`${key} = ${tomlString(d[key].trim())}`);
	}
	if (d.description.trim()) lines.push(`description_file = ${tomlString(DESCRIPTION_FILE)}`);
	if (Object.keys(translationsOf(d.translations)).length) lines.push(`translations_file = ${tomlString(TRANSLATIONS_FILE)}`);
	if (d.commands.length) lines.push(`commands = ${tomlList(d.commands)}`);
	if (d.trailer.trim()) lines.push(`trailer = ${tomlString(d.trailer.trim())}`);
	if (d.port) {
		lines.push('', '[directory.port]', `upstream = ${tomlString(d.upstream.trim())}`, `project_page = ${tomlString(d.projectPage.trim())}`);
		lines.push(`authors = ${tomlList(d.authors)}`, `maintainers = ${tomlList(d.maintainers)}`, `license_or_permission = ${tomlString(d.permission.trim())}`);
	}
	lines.push('', '[[directory.compatibility]]', `mc_version = ${tomlString(MINECRAFT.version)}`, `protocol = ${MINECRAFT.protocol}`);
	lines.push(`calcite_version = ${tomlString(d.calcite)}`, `players = "no_client_install"`);
	return `${lines.join('\n')}\n`;
}

const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const positive = (v: unknown): number => (typeof v === 'number' && Number.isSafeInteger(v) && v > 0 ? v : 0);

/** A draft as GET /api/v1/projects lists it, or null when it isn't one. */
export function listedDraftOf(v: unknown): ListedDraft | null {
	if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
	const p = v as Record<string, unknown>;
	const id = text(p.id);
	const revision = positive(p.revision);
	if (!PLUGIN_ID.test(id) || !revision) return null;
	return {
		id,
		name: text(p.name),
		port: p.kind === 'port',
		category: text(p.category),
		summary: text(p.summary),
		tags: Array.isArray(p.tags) ? p.tags.filter((t): t is string => typeof t === 'string') : [],
		source: text(p.repository),
		homepage: text(p.homepage),
		issues: text(p.issues),
		license: text(p.license),
		commands: Array.isArray(p.commands) ? p.commands.filter((c): c is string => typeof c === 'string') : [],
		trailer: text(p.trailer),
		calcite: text(p.calcite),
		upstream: text(p.original),
		projectPage: text(p.upstream),
		authors: listOf(text(p.authors)),
		maintainers: listOf(text(p.maintainers)),
		permission: text(p.permission),
		revision,
		updated: positive(p.updated) * 1000,
		another_owns: p.another_owns === true,
	};
}

/** A draft as GET and PUT /api/v1/projects/<id> answer it, or null when it isn't one. */
export function draftOf(v: unknown): Draft | null {
	const listed = listedDraftOf(v);
	if (!listed) return null;
	const p = v as Record<string, unknown>;
	return { ...listed, description: text(p.description), translations: translationsOf(p.translations) };
}

/** The body PUT /api/v1/projects/<id> takes for the draft: a new one with its kind, or an edit at
 *  the revision it was read at. An empty field goes as null, which clears it. */
export function fieldsOf(d: Draft): Record<string, unknown> {
	const or = (s: string) => s.trim() || null;
	const translations = translationsOf(d.translations);
	return {
		...(d.revision > 0 ? { revision: d.revision } : {}),
		kind: d.port ? 'port' : 'plugin',
		name: d.name.trim(),
		summary: d.summary.trim(),
		category: or(d.category),
		tags: d.tags,
		repository: or(d.source),
		homepage: or(d.homepage),
		issues: or(d.issues),
		license: or(d.license),
		description: d.description.trim() ? d.description : null,
		translations: Object.keys(translations).length ? translations : null,
		commands: d.commands.length ? d.commands : null,
		trailer: or(d.trailer),
		calcite: or(d.calcite),
		original: or(d.upstream),
		upstream: or(d.projectPage),
		authors: d.authors.length ? d.authors.join(', ') : null,
		maintainers: d.maintainers.length ? d.maintainers.join(', ') : null,
		permission: or(d.permission),
	};
}

/** The form's field for each of the API's that has another name. */
const API_FIELDS: Record<string, DraftField> = { repository: 'source', original: 'upstream', upstream: 'projectPage' };
const SAME_FIELDS: DraftField[] = ['id', 'name', 'category', 'summary', 'tags', 'homepage', 'issues', 'license', 'calcite', 'permission', 'description', 'commands', 'trailer', 'authors', 'maintainers'];

/** The form's field a refused draft names, and the language when it's a translation, or null when
 *  the form has none. */
export function refusedField(e: unknown): { field: DraftField; locale?: DirectoryLocale } | null {
	if (!(e instanceof ApiError)) return null;
	const [head, language, part] = e.field.split('.');
	if (head === 'translations') {
		const locale = DIRECTORY_LOCALES.find((l) => l === language);
		const field = (['name', 'summary', 'description'] as const).find((f) => f === part);
		return locale && field ? { field, locale } : null;
	}
	const field = Object.hasOwn(API_FIELDS, head) ? API_FIELDS[head] : SAME_FIELDS.find((f) => f === head);
	return field ? { field } : null;
}

/** The signed-in publisher's drafts, the newest first. */
export async function drafts(): Promise<ListedDraft[]> {
	const r = await api<{ drafts?: unknown }>('GET', '/projects');
	return (Array.isArray(r.drafts) ? r.drafts : []).map(listedDraftOf).filter((x): x is ListedDraft => x !== null);
}

/** The whole of the draft `listed` among those `opened`, or null when it has to be read: it hasn't
 *  been, or it was saved elsewhere since. One deleted and made again starts at revision 1 too. */
export function wholeOf(listed: ListedDraft | null, opened: ReadonlyMap<string, Draft>): Draft | null {
	const whole = listed && opened.get(listed.id);
	return whole && whole.revision === listed.revision && whole.updated === listed.updated ? whole : null;
}

function answered(r: { project?: unknown }): Draft {
	const d = draftOf(r.project);
	if (!d) throw new TypeError('the directory answered something that is not a draft');
	return d;
}

/** The signed-in publisher's draft with this ID, whole. */
export const draft = (id: string) => api<{ project?: unknown }>('GET', `/projects/${enc(id)}`).then(answered);

/** Saves the draft, answering it as the directory keeps it. */
export const saveDraft = (token: string, d: Draft) => api<{ project?: unknown }>('PUT', `/projects/${enc(d.id)}`, token, fieldsOf(d)).then(answered);

/** Removes the project: its draft and, until a release is approved, its uploads. Answers `draft` when only the draft went. */
export const removeProject = (token: string, id: string) => api<{ removed: true | 'draft' }>('DELETE', `/projects/${enc(id)}`, token).then((r) => r.removed);

// The publisher profile. Nothing public shows it yet (CAL-1930).

export interface Profile {
	name: string;
	bio: string;
	website: string;
	discord: string;
	x: string;
}

export const BIO_MAX = 300;
export const emptyProfile = (): Profile => ({ name: '', bio: '', website: '', discord: '', x: '' });
export const X_HANDLE = /^@?[A-Za-z0-9_]{1,15}$/;

export type ProfileField = keyof Profile;
export type ProfileProblem = { field: ProfileField; kind: 'long' | 'format' | 'link' | 'hidden'; max?: number };

export function profileProblems(p: Profile): ProfileProblem[] {
	const out: ProfileProblem[] = [];
	if (chars(p.name) > NAME_MAX) out.push({ field: 'name', kind: 'long', max: NAME_MAX });
	if (chars(p.bio) > BIO_MAX) out.push({ field: 'bio', kind: 'long', max: BIO_MAX });
	for (const field of ['website', 'discord'] as const) {
		if (p[field] && !isLink(p[field])) out.push({ field, kind: 'link' });
	}
	if (hasHidden(p.name)) out.push({ field: 'name', kind: 'hidden' });
	if (hasHidden(p.bio, true)) out.push({ field: 'bio', kind: 'hidden' });
	if (p.x && !X_HANDLE.test(p.x)) out.push({ field: 'x', kind: 'format' });
	return out;
}

/** The form's field a refused profile names, or null. */
export const refusedProfileField = (e: unknown): ProfileField | null =>
	e instanceof ApiError ? ((['name', 'bio', 'website', 'discord', 'x'] as const).find((f) => f === e.field) ?? null) : null;

/** A profile as GET /api/v1/profile gives it, each member text. */
export function profileOf(v: unknown): Profile {
	const p = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
	return { name: text(p.name), bio: text(p.bio), website: text(p.website), discord: text(p.discord), x: text(p.x) };
}

export const profile = () => api<{ profile?: unknown }>('GET', '/profile').then((r) => profileOf(r.profile));
export const saveProfile = (token: string, p: Profile) => api<{ profile?: unknown }>('PUT', '/profile', token, p).then((r) => profileOf(r.profile));
