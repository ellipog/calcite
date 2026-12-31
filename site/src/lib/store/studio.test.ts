import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import { LocaleProvider } from '@/components/locale-provider';
import { StoreProvider } from '@/components/store/context';
import { DraftForm, problemLine } from '@/components/store/studio/draft';
import { KeyRow, Publishing } from '@/components/store/studio/publishing';
import { ProjectStudio, ReleaseRow, RemovalNotes } from '@/components/store/studio/project';
import { TrailerButton } from '@/components/store/player';
import { StudioContext } from '@/components/store/studio/shell';
import { CLIENT_NB } from '@/lib/i18n/client-nb';
import { STORE_EN, type StoreDict } from '@/lib/i18n/store-en';
import { STORE_ES } from '@/lib/i18n/store-es';
import { STORE_JA } from '@/lib/i18n/store-ja';
import { STORE_NB } from '@/lib/i18n/store-nb';
import { STORE_PT } from '@/lib/i18n/store-pt';
import { STORE_SV } from '@/lib/i18n/store-sv';
import { STORE_ZH } from '@/lib/i18n/store-zh';
import { read, ROOT } from '@/lib/repo';
import { change, csv, daily, dailyActivity, dailyRate, dates, ownUploads, points, rate, split, timesOf, total, viewsOf, type ActivityDay } from './analytics';
import { ApiError } from './admin';
import { acceptCredit, creditError, credits, inviteCredit, removeCredit } from './credits';
import { creatorKeys, issueCreatorKey, MCP_TOOLS, mcpUrl, revokeCreatorKey } from './publishing';
import {
	directoryToml,
	draft as loadDraft,
	draftOf,
	drafts,
	draftProblems,
	emptyProfile,
	fieldsOf,
	canUndo,
	currentOf,
	editsOf,
	EDITS_MAX,
	isDirty,
	revertEdits,
	undoEdit,
	wholeOf,
	withEdit,
	isPageLink,
	linesOf,
	cropAxis,
	dragged,
	emptyDraft,
	galleryOf,
	iconOf,
	labelOf,
	listedDraftOf,
	listOf,
	maintained,
	mediaSrc,
	moved,
	moveGallery,
	profile,
	profileOf,
	profileProblems,
	projectsOf,
	publisherName,
	refusedField,
	refusedProfileField,
	removalOf,
	removeProject,
	RESERVED_IDS,
	runCropSave,
	saveDraft,
	saveCrop,
	saveProfile,
	setFocus,
	STATUSES,
	tomlString,
	uploadBundle,
	uploads,
	takeOut,
	withdrawUpload,
	type Draft,
	type MediaItem,
	type Removal,
	ownedByAnother,
	readsMedia,
	type Upload,
	TRAILER_MB,
	trailerOf,
	trailerProblem,
} from './studio';
import { clock, nextRate, RATES, seekStep } from './player';
import { STORE_BASE, studioPath } from './config';
import { CATEGORIES, DIRECTORY_LOCALES, editorLocale } from './listing';

const realFetch = globalThis.fetch;
afterEach(() => {
	globalThis.fetch = realFetch;
});

type Sent = { url: string; init: RequestInit };
function fake(answers: unknown[], status = 200): Sent[] {
	const sent: Sent[] = [];
	globalThis.fetch = (async (url: string, init: RequestInit) => {
		sent.push({ url, init });
		return new Response(JSON.stringify(answers[Math.min(sent.length - 1, answers.length - 1)]), { status, headers: { 'Content-Type': 'application/json' } });
	}) as typeof fetch;
	return sent;
}

const DAY = 86400;
const NOW = 1797238800;

function upload(over: Partial<Upload> = {}): Upload {
	return {
		id: 'teacup',
		version: '1.0.0',
		sha256: 'a'.repeat(64),
		state: 'pending',
		feedback: null,
		size: 1024,
		route: 'manual',
		entry: { name: 'Teacup' } as unknown as Upload['entry'],
		staged_at: NOW - DAY,
		decided_at: null,
		published_at: null,
		revoked_at: null,
		release_notes: null,
		tag: null,
		revoked_reason: null,
		taken_down: false,
		by_creator: false,
		another_owns: false,
		own_upload: true,
		...over,
	};
}

const draft = (over: Partial<Draft> = {}): Draft => ({ ...emptyDraft(), id: 'teacup', name: 'Teacup', category: 'utility', summary: 'Tea.', calcite: '0.1.0', ...over });

const STUDIO = {
	token: 'tok',
	account: { provider: 'github' as const, account_id: '1' },
	publisher: 'Cy',
	verified: false,
	uploads: [],
	projects: [],
	drafts: [],
	opened: new Map<string, Draft>(),
	openDraft: async () => {},
	saveDraft: async (x: Draft) => x,
	removeProject: async () => true as const,
	withdraw: async () => {},
	takeOut: async () => true,
	profile: emptyProfile(),
	saveProfile: async () => {},
	reload: async () => {},
	version: 0,
	run: async () => true,
	fail: () => {},
	busy: false,
};

test('draft translations round-trip as optional bundle metadata', () => {
	const translated = draft({ translations: { ja: { name: ' お茶 ', description: '# お茶' }, es: { summary: ' ' }, pl: { summary: ' Wróć do domu. ' } } });
	const fields = fieldsOf(translated);
	assert.deepEqual(fields.translations, { ja: { name: 'お茶', description: '# お茶' }, pl: { summary: 'Wróć do domu.' } });
	assert.deepEqual(draftOf({ ...fields, id: translated.id, revision: 1 })?.translations, fields.translations);
	assert.match(directoryToml(translated), /translations_file = "assets\/translations\.json"/);
	assert.doesNotMatch(directoryToml(draft()), /translations_file/);
	assert.deepEqual(draftOf({ id: translated.id, revision: 1 })?.translations, {});
});

test('a reader language outside the directory starts the editor in English and never enters the bundle', () => {
	assert.deepEqual(DIRECTORY_LOCALES, ['en', 'zh', 'ja', 'es', 'pt', 'nb', 'sv', 'de', 'pl']);
	for (const locale of DIRECTORY_LOCALES) assert.equal(editorLocale(locale), locale);
	assert.equal(editorLocale('ru'), 'en');
	const translations = { ru: { name: 'Reader only', description: '# Other' }, ja: { name: ' ' } };
	const d = draft({ description: '# Default\n', translations });
	assert.equal(fieldsOf(d).description, d.description);
	assert.equal(fieldsOf(d).translations, null);
	assert.doesNotMatch(directoryToml(d), /translations_file/);
	assert.deepEqual(draftOf({ id: d.id, revision: 1, translations })?.translations, {});
});

function media(over: Partial<MediaItem>): MediaItem {
	return { kind: 'gallery', sha256: 'b'.repeat(64), state: 'approved', position: 0, focus: 50, alt: '', url: null, width: 1920, height: 1080, reason: null, ...over } as MediaItem;
}

test('uploads follows the pages to the end', async () => {
	const sent = fake([
		{ uploads: [upload()], next: 'a'.repeat(64) },
		{ uploads: [upload({ sha256: 'c'.repeat(64) })], next: null },
	]);
	const list = await uploads();
	assert.equal(list.length, 2);
	assert.deepEqual(
		sent.map((s) => s.url),
		['/api/v1/uploads?limit=100', `/api/v1/uploads?after=${'a'.repeat(64)}&limit=100`],
	);
	assert.equal(sent[0].init.credentials, 'same-origin');
});

test('a bundle goes up as its bytes, with the form token', async () => {
	const sent = fake([{ upload: { id: 'teacup', version: '1.0.0', sha256: 'a'.repeat(64), state: 'pending' } }]);
	const file = new Blob([new Uint8Array([1, 2, 3])]);
	const staged = await uploadBundle('tok', file);
	assert.equal(staged.id, 'teacup');
	assert.equal(sent[0].url, '/api/v1/uploads');
	assert.equal(sent[0].init.method, 'POST');
	assert.equal(sent[0].init.body, file);
	const headers = sent[0].init.headers as Record<string, string>;
	assert.equal(headers['Content-Type'], 'application/octet-stream');
	assert.equal(headers['X-Form-Token'], 'tok');
});

test('credits keep the publisher list separate from the inbox and reply to a specific invitation', async () => {
	const publisher = { provider: 'github', account_id: '1', login: 'owner' };
	const creator = { provider: 'github', account_id: '2', login: null };
	const invitation = { id: 'teacup', credit: 17, publisher, creator, accepted: false };
	const list = { credits: [invitation] };
	const sent = fake([list, list, { changed: true }]);
	assert.deepEqual(await credits('teacup'), [invitation]);
	assert.deepEqual(await credits(), [invitation]);
	await inviteCredit('tok', 'teacup', 'ann');
	await acceptCredit('tok', 17);
	await removeCredit('tok', 17);
	assert.deepEqual(
		sent.map((s) => [s.init.method, s.url]),
		[
			['GET', '/api/v1/ids/teacup/credits'],
			['GET', '/api/v1/credits'],
			['POST', '/api/v1/ids/teacup/credits'],
			['POST', '/api/v1/credits/17/accept'],
			['DELETE', '/api/v1/credits/17'],
		],
	);
	assert.equal(sent[2].init.body, JSON.stringify({ login: 'ann' }));
	for (const s of sent.slice(2)) assert.equal(new Headers(s.init.headers).get('X-Form-Token'), 'tok');

	for (const row of [null, { ...invitation, accepted: 'false' }, { ...invitation, credit: 0 }, { ...invitation, id: 'other' }, { ...invitation, creator: publisher }]) {
		fake([{ credits: [row] }]);
		await assert.rejects(credits('teacup'), TypeError);
	}
});

test('Studio explains invitation errors and leaves session and network failures to the shell', () => {
	assert.equal(creditError(new ApiError(400, 'bad_request', '')), 'unknown');
	assert.equal(creditError(new ApiError(404, 'unknown_login', '')), 'unknown');
	assert.equal(creditError(new ApiError(404, 'not_found', '')), 'conflict');
	assert.equal(creditError(new ApiError(409, 'credit_conflict', '')), 'conflict');
	assert.equal(creditError(new ApiError(409, 'credit_limit', '')), 'limit');
	assert.equal(creditError(new ApiError(409, 'self_invite', '')), 'self');
	assert.equal(creditError(new ApiError(401, 'signed_out', '')), null);
	assert.equal(creditError(new TypeError()), null);
});

test('creator keys go through the session routes, writes with the form token', async () => {
	const key = { id: 'k'.repeat(43), created: 60 };
	const sent = fake([{ keys: [key] }, { key, token: 'secret' }, null]);
	assert.deepEqual(await creatorKeys(), [key]);
	assert.equal((await issueCreatorKey('tok')).token, 'secret');
	await revokeCreatorKey('tok', key.id);
	assert.deepEqual(
		sent.map((s) => [s.init.method, s.url]),
		[
			['GET', '/api/v1/creator-keys'],
			['POST', '/api/v1/creator-keys'],
			['DELETE', `/api/v1/creator-keys/${key.id}`],
		],
	);
	assert.equal((sent[1].init.headers as Record<string, string>)['X-Form-Token'], 'tok');
	assert.equal((sent[2].init.headers as Record<string, string>)['X-Form-Token'], 'tok');
	assert.equal(mcpUrl('https://calcitemc.com/'), 'https://calcitemc.com/mcp');
	assert.equal(new Set(MCP_TOOLS.map((t) => t.name)).size, MCP_TOOLS.length);
});



test('media sources are this site or https only', () => {
	assert.equal(mediaSrc('/store-fixtures/x.png'), '/store-fixtures/x.png');
	assert.equal(mediaSrc('https://media.example/x.png'), 'https://media.example/x.png');
	for (const bad of ['//evil.example/x.png', 'javascript:alert(1)', 'http://media.example/x.png', '/\\evil', 'data:image/png;base64,AA', null]) assert.equal(mediaSrc(bad), null, String(bad));
});

test('the gallery is in order without refusals, and the icon in review shows first', () => {
	const list = [
		media({ sha256: '1', position: 2 }),
		media({ sha256: '2', position: 0 }),
		media({ sha256: '3', position: 1, state: 'rejected' }),
		media({ sha256: 'i1', kind: 'icon', state: 'approved' }),
		media({ sha256: 'i2', kind: 'icon', state: 'pending' }),
	];
	assert.deepEqual(
		galleryOf(list).map((m) => m.sha256),
		['2', '1'],
	);
	assert.equal(iconOf(list)?.sha256, 'i2');
	assert.equal(iconOf(list.slice(0, 4))?.sha256, 'i1');
	assert.equal(iconOf([]), null);
	const g = galleryOf(list);
	assert.deepEqual(moved(g, 0, 1), ['1', '2']);
	assert.deepEqual(moved(g, 0, -1), ['2', '1']);
	assert.deepEqual(moved(g, 1, 1), ['2', '1']);
	assert.deepEqual(moveGallery([...g, { ...g[0], sha256: '3' }], 0, 2), ['1', '3', '2']);
});

test('a banner crop counts as saved only once the directory takes it', async () => {
	const kept: number[] = [];
	const digest = 'b'.repeat(64);
	fake([{ error: 'bad_request', message: 'No.' }], 400);
	await assert.rejects(
		saveCrop('tok', 'teacup', digest, 30, (f) => kept.push(f)),
		(e: unknown) => e instanceof ApiError && e.status === 400,
	);
	assert.equal(kept.length, 0);
	globalThis.fetch = (async () => {
		throw new TypeError('offline');
	}) as unknown as typeof fetch;
	await assert.rejects(saveCrop('tok', 'teacup', digest, 30, (f) => kept.push(f)), TypeError);
	assert.equal(kept.length, 0);
	const sent = fake([{ changed: true }]);
	await saveCrop('tok', 'teacup', digest, 30, (f) => kept.push(f));
	assert.deepEqual(kept, [30]);
	assert.equal(sent[0].url, `/api/v1/ids/teacup/media/${digest}`);
	assert.equal(sent[0].init.method, 'PUT');
	assert.equal(sent[0].init.body, JSON.stringify({ focus: 30 }));
	assert.equal((sent[0].init.headers as Record<string, string>)['X-Form-Token'], 'tok');
});

test('a busy crop save does not send the discarded value and can save the latest value when free', async () => {
	const sent = fake([{ changed: true }]);
	const saved: number[] = [];
	let reloads = 0;
	const save = (focus: number) => () => saveCrop('tok', 'teacup', 'b'.repeat(64), focus, (f) => saved.push(f));
	const reload = async () => { reloads++; };
	assert.equal(await runCropSave(async () => false, save(30), reload), 'busy');
	assert.deepEqual(saved, []);
	assert.equal(sent.length, 0);
	assert.equal(reloads, 0);
	assert.equal(await runCropSave(async (action) => { await action(); return true; }, save(40), reload), 'saved');
	assert.deepEqual(saved, [40]);
	assert.equal(sent[0].init.body, JSON.stringify({ focus: 40 }));
	assert.equal(reloads, 1);
});

test('a rejected crop save stays unsaved and the same value can be retried', async () => {
	const saved: number[] = [];
	const save = () => saveCrop('tok', 'teacup', 'b'.repeat(64), 30, (f) => saved.push(f));
	const reload = async () => {};
	const run = async (action: () => Promise<void>) => {
		try {
			await action();
			return true;
		} catch {
			return false;
		}
	};
	fake([{ error: 'bad_request', message: 'No.' }], 400);
	assert.equal(await runCropSave(run, save, reload), 'failed');
	assert.deepEqual(saved, []);
	fake([{ changed: true }]);
	assert.equal(await runCropSave(run, save, reload), 'saved');
	assert.deepEqual(saved, [30]);
});

test('the banner is cropped on the side its frame cuts, and a drag moves the crop across what is cut', async () => {
	assert.equal(cropAxis(1920, 1080), 'y');
	assert.equal(cropAxis(3000, 1000), 'x');
	assert.equal(cropAxis(2000, 1000), null);
	assert.equal(dragged(50, 0, 200), 50);
	assert.equal(dragged(50, 100, 200), 0);
	assert.equal(dragged(50, -40, 200), 70);
	assert.equal(dragged(10, 100, 200), 0);
	assert.equal(dragged(90, -100, 200), 100);
	assert.equal(dragged(50, 1, 3), 17);
	const sha = 'b'.repeat(64);
	const sent = fake([{ changed: true }]);
	await setFocus('t', 'teacup', sha, 30);
	assert.equal(sent[0].init.method, 'PUT');
	assert.ok(sent[0].url.endsWith(`/ids/teacup/media/${sha}`), sent[0].url);
	assert.deepEqual(JSON.parse(String(sent[0].init.body)), { focus: 30 });
});

test('the trailer in review plays first, and a file the directory would refuse is caught first', () => {
	const list = [media({ sha256: 't1', kind: 'trailer', type: 'webm', state: 'approved' }), media({ sha256: 't2', kind: 'trailer', type: 'webm', state: 'pending' })];
	assert.equal(trailerOf(list)?.sha256, 't2');
	assert.equal(trailerOf(list.slice(0, 1))?.sha256, 't1');
	assert.equal(trailerOf([media({ sha256: 'i', kind: 'icon' })]), null);
	assert.equal(galleryOf(list).length, 0);

	const file = (type: string, name = 'clip.webm', size = 1024) => ({ type, name, size });
	assert.equal(trailerProblem(file('video/webm')), null);
	assert.equal(trailerProblem(file('', 'CLIP.WEBM')), null, 'a WebM the browser has no type for');
	assert.equal(trailerProblem(file('video/mp4', 'clip.mp4')), 'type');
	assert.equal(trailerProblem(file('', 'clip.mkv')), 'type');
	assert.equal(trailerProblem(file('video/webm', 'clip.webm', TRAILER_MB * 1024 * 1024)), null);
	assert.equal(trailerProblem(file('video/webm', 'clip.webm', TRAILER_MB * 1024 * 1024 + 1)), 'size');
	const read = (duration: number, width = 1920, height = 1080) => trailerProblem(file('video/webm'), { duration, width, height });
	assert.equal(read(60), null);
	assert.equal(read(60.5), 'length');
	assert.equal(read(Infinity), null, 'a length the browser cannot tell is left to the directory');
	assert.equal(read(10, 1080, 1920), null, 'portrait');
	assert.equal(read(10, 1921, 1080), 'frame');
	assert.equal(read(10, 1440, 1440), 'frame');
});

test('the player counts time in minutes and steps through its speeds', () => {
	assert.equal(clock(0), '0:00');
	assert.equal(clock(9.9), '0:09');
	assert.equal(clock(75), '1:15');
	assert.equal(clock(NaN), '0:00');
	assert.equal(clock(-3), '0:00');
	assert.deepEqual(
		RATES.map((r) => nextRate(r)),
		[0.75, 1, 1.25, 1.5, 2, 0.5],
	);
	assert.equal(nextRate(3), 0.5, 'an unknown speed starts over');
	assert.equal(seekStep(60), 5);
	assert.equal(seekStep(20), 2);
	const closed = renderToStaticMarkup(createElement(TrailerButton, { name: 'Pillow Ferry', src: 'https://media.example.invalid/t.webm', label: STORE_EN.page.play }));
	assert.match(closed, /<button type="button" class="play">/);
	assert.ok(closed.includes(STORE_EN.page.play));
	assert.ok(!closed.includes('<video'), 'the video loads only once opened');
});

test('projects group uploads by ID and take their state from them', () => {
	const live = upload({ sha256: '1', state: 'approved', decided_at: NOW - 3 * DAY, published_at: NOW - 3 * DAY, staged_at: NOW - 4 * DAY });
	const next = upload({ sha256: '2', version: '1.1.0', staged_at: NOW - DAY });
	const other = upload({ id: 'kettle', sha256: '3', state: 'rejected', feedback: 'No.', staged_at: NOW - 2 * DAY, decided_at: NOW - 2 * DAY });
	const gone = upload({ id: 'saucer', sha256: '4', state: 'approved', published_at: NOW - 9 * DAY, revoked_at: NOW - 8 * DAY, staged_at: NOW - 10 * DAY });
	const projects = projectsOf([live, next, other, gone], [draft({ id: 'mug', name: 'Mug', updated: (NOW - 5 * DAY) * 1000 }), draft({ updated: (NOW - 7 * DAY) * 1000 })]);
	assert.deepEqual(
		projects.map((p) => [p.id, p.status]),
		[
			['teacup', 'review'],
			['kettle', 'rejected'],
			['mug', 'draft'],
			['saucer', 'revoked'],
		],
	);
	const teacup = projects[0];
	assert.equal(teacup.live?.sha256, '1');
	assert.deepEqual(
		teacup.releases.map((u) => u.sha256),
		['2', '1'],
	);
	assert.equal(teacup.draft?.summary, 'Tea.');
	assert.equal(projectsOf([live], [])[0].status, 'live');
	for (const p of projects) assert.ok(STATUSES.includes(p.status));
});

test('projects with the same name are told apart by their IDs', () => {
	const projects = projectsOf([], [draft({ id: 'homes', name: 'Homes' }), draft({ id: 'homes_two', name: 'Homes' }), draft({ id: 'mug', name: 'Mug' })]);
	assert.equal(labelOf('homes', projects), 'Homes (homes)');
	assert.equal(labelOf('homes_two', projects), 'Homes (homes_two)');
	assert.equal(labelOf('mug', projects), 'Mug');
	assert.equal(labelOf('gone', projects), 'gone');
});

test('no plugin ID can be the name of a store page', () => {
	const pages = readdirSync(join(ROOT, 'site/src/app/[locale]', STORE_BASE), { withFileTypes: true }).flatMap((e) => {
		if (e.isDirectory()) return e.name.startsWith('[') ? [] : [e.name];
		// a file Next serves at its own name, such as opengraph-image.tsx
		const name = e.name.replace(/\.tsx?$/, '');
		return name === e.name || ['page', 'layout', 'loading', 'error', 'not-found', 'template', 'default'].includes(name) ? [] : [name];
	});
	assert.deepEqual(pages.sort(), ['admin', 'creators', 'opengraph-image', 'ports', 'studio']);
	for (const name of pages) assert.ok(RESERVED_IDS.has(name), name);
	// the directory refuses the same IDs
	const rule = /fn reserved_directory_id[^}]*\}/.exec(read('src/plugin/directory_listing.calx'))?.[0] ?? '';
	const refused = [...rule.matchAll(/id == "([^"]+)"/g)].map((m) => m[1]);
	assert.deepEqual([...refused, 'minecraft', 'calcite'].sort(), [...RESERVED_IDS].sort());
});

test('a draft is checked as the directory checks its table', () => {
	const cats = ['utility'];
	assert.deepEqual(draftProblems(draft(), cats), []);
	assert.deepEqual(
		draftProblems(emptyDraft(), cats).map((p) => p.field),
		['id', 'name', 'category', 'summary', 'calcite'],
	);
	assert.deepEqual(draftProblems(draft({ id: '1teacup' }), cats), [{ field: 'id', kind: 'format' }]);
	for (const id of ['minecraft', 'calcite', 'admin', 'creators', 'opengraph-image', 'plugins', 'ports', 'studio']) {
		assert.deepEqual(draftProblems(draft({ id }), cats), [{ field: 'id', kind: 'format' }], id);
	}
	assert.deepEqual(draftProblems(draft(), cats, ['teacup']), [{ field: 'id', kind: 'taken' }]);
	assert.deepEqual(draftProblems(draft({ summary: 'x'.repeat(257) }), cats), [{ field: 'summary', kind: 'long', max: 256 }]);
	assert.deepEqual(draftProblems(draft({ summary: '字'.repeat(256) }), cats), [], 'characters, not bytes');
	assert.deepEqual(draftProblems(draft({ tags: ['a', 'b', 'c', 'd', 'e', 'f'] }), cats), [{ field: 'tags', kind: 'tags', max: 5 }]);
	assert.deepEqual(draftProblems(draft({ tags: ['Tea'] }), cats), [{ field: 'tags', kind: 'format' }]);
	assert.deepEqual(draftProblems(draft({ calcite: '1.0' }), cats), [{ field: 'calcite', kind: 'format' }]);
	assert.deepEqual(draftProblems(draft({ description: 'x'.repeat(20001) }), cats), [{ field: 'description', kind: 'long', max: 20000 }]);
	assert.deepEqual(
		draftProblems(draft({ port: true }), cats).map((p) => p.field),
		['authors', 'maintainers', 'upstream', 'projectPage', 'permission'],
	);
});

test('a draft the directory would refuse names the field instead of being sent', () => {
	const cats = ['utility'];
	const port = (over: Partial<Draft> = {}) =>
		draft({ port: true, upstream: 'Old Teacup', projectPage: 'https://example.org/mod/teacup', authors: ['Ann', 'Bo'], maintainers: ['Cy'], permission: 'MIT', ...over });
	assert.deepEqual(draftProblems(port(), cats), []);
	// and names who maintains it
	assert.equal(fieldsOf(port({ maintainers: ['Cy', 'Di'] })).maintainers, 'Cy, Di');
	assert.equal(fieldsOf(port({ maintainers: [] })).maintainers, null);
	assert.deepEqual(draftProblems(port({ maintainers: [] }), cats), [{ field: 'maintainers', kind: 'required' }]);
	assert.deepEqual(draftProblems(port({ maintainers: ['c'.repeat(257)] }), cats), [{ field: 'maintainers', kind: 'long', max: 256 }]);
	assert.deepEqual(draftProblems(port({ maintainers: ['Cy ​'] }), cats), [{ field: 'maintainers', kind: 'hidden' }]);
	// a port credits its original authors, and a plugin has none to credit
	assert.equal(fieldsOf(port({ authors: [] })).authors, null);
	assert.deepEqual(draftProblems(port({ authors: [] }), cats), [{ field: 'authors', kind: 'required' }]);
	assert.deepEqual(draftProblems(draft({ authors: [] }), cats), []);
	// the directory keeps them as one text, joined
	assert.deepEqual(draftProblems(port({ authors: ['a'.repeat(127), 'b'.repeat(127)] }), cats), []);
	assert.deepEqual(draftProblems(port({ authors: ['a'.repeat(127), 'b'.repeat(128)] }), cats), [{ field: 'authors', kind: 'long', max: 256 }]);
	for (const field of ['upstream', 'permission'] as const) {
		assert.deepEqual(draftProblems(port({ [field]: 'x'.repeat(257) }), cats), [{ field, kind: 'long', max: 256 }]);
	}

	const refused = ['http://example.org/x', 'https://example.org/x#readme', 'https://example.org/x?tab=readme', 'https://example.org:8443/x', 'https://localhost/x', `https://example.org/${'a'.repeat(237)}`];
	for (const field of ['source', 'homepage', 'issues'] as const) {
		for (const link of refused) assert.deepEqual(draftProblems(draft({ [field]: link }), cats), [{ field, kind: 'link' }], link);
		for (const link of ['https://example.org', ' https://example.org/x ', ' ']) assert.deepEqual(draftProblems(draft({ [field]: link }), cats), [], link);
	}
	for (const link of [...refused, 'https://example.org', 'https://example.org/x.jar']) {
		assert.deepEqual(draftProblems(port({ projectPage: link }), cats), [{ field: 'projectPage', kind: 'link' }], link);
	}

	// a pasted space around a link goes when it's saved
	const spaced = port({ projectPage: ' https://example.org/mod/teacup ', trailer: ' https://example.org/trailer ' });
	assert.deepEqual(draftProblems(spaced, cats), []);
	assert.deepEqual([fieldsOf(spaced).upstream, fieldsOf(spaced).trailer], ['https://example.org/mod/teacup', 'https://example.org/trailer']);

	// invisible characters, such as the one that ends the red heart emoji
	const heart = '\u2764\uFE0F';
	for (const field of ['name', 'summary', 'license', 'description', 'upstream', 'permission'] as const) {
		assert.deepEqual(draftProblems(port({ [field]: `Tea ${heart}` }), cats), [{ field, kind: 'hidden' }]);
	}
	assert.deepEqual(draftProblems(port({ authors: ['Ann', heart] }), cats), [{ field: 'authors', kind: 'hidden' }]);
	assert.deepEqual(draftProblems(draft({ commands: ['/tea \u200B'] }), cats), [{ field: 'commands', kind: 'hidden' }]);
	for (const field of ['name', 'summary', 'description'] as const) {
		assert.deepEqual(draftProblems(draft({ translations: { es: { [field]: 'Té' }, ja: { [field]: heart } } }), cats), [{ field, kind: 'hidden', locale: 'ja' }]);
	}
	assert.deepEqual(draftProblems(draft({ summary: 'Tea\nand cups' }), cats), [{ field: 'summary', kind: 'hidden' }], 'a summary is one line');
	const lines = 'Tea \u{1F375}\n\t\\ cups\r\n';
	assert.deepEqual(draftProblems(draft({ description: lines, translations: { ja: { description: lines } } }), cats), []);
});

test('a draft makes the [directory] table packaging.md describes', () => {
	assert.equal(tomlString('a "b"\\\n\u0001'), '"a \\"b\\"\\\\\\n\\u0001"');
	assert.equal(
		directoryToml(draft({ tags: ['tea', 'cups'], source: 'https://example.org/src', description: '# Tea', license: 'MIT' })),
		[
			'[directory]',
			'summary = "Tea."',
			'category = "utility"',
			'tags = ["tea", "cups"]',
			'source = "https://example.org/src"',
			'license = "MIT"',
			'description_file = "assets/description.md"',
			'',
			'[[directory.compatibility]]',
			'mc_version = "26.4.1"',
			'protocol = 779',
			'calcite_version = "0.1.0"',
			'players = "no_client_install"',
			'',
		].join('\n'),
	);
	assert.deepEqual(listOf(' a, b,,a , c '), ['a', 'b', 'c']);
});

const PORT = {
	port: true, tags: ['tea', 'cups'], source: 'https://example.org/src', license: 'MIT', commands: ['/tea <cup>'], trailer: 'https://example.org/trailer',
	upstream: 'Old Teacup', projectPage: 'https://example.org/mod/teacup', authors: ['Ann', 'Bo'], permission: 'MIT',
};

test("a complete port's table is the one the bundle check passes", () => {
	const port = maintained(draft(PORT), 'Cy "Kettle" Works');
	assert.deepEqual(draftProblems(port, ['utility']), []);
	// src/test/plugin_directory_inspect.calx checks this one as a bundle's
	const checked = /const STUDIO_PORT: str = #"\n([^]*?)"#\n/.exec(read('src/test/plugin_directory_inspect.calx'))?.[1];
	assert.equal(directoryToml(port), checked);

	// a port that names its maintainers keeps them, and a plugin has none
	assert.deepEqual(maintained(draft({ ...PORT, maintainers: ['Di'] }), 'Cy').maintainers, ['Di']);
	assert.deepEqual(maintained(draft(), 'Cy').maintainers, []);

	assert.equal(publisherName('Cy', 'cy-login'), 'Cy');
	assert.equal(publisherName('', 'cy-login'), 'cy-login');
	assert.equal(publisherName('', null), '');
	assert.deepEqual(maintained(draft(PORT), publisherName('Kettle, Inc.')).maintainers, ['Kettle Inc.'], 'a name with a comma is one maintainer');
});

test('a license is an SPDX expression, as the bundle check takes one', () => {
	const calx = read('src/test/plugin_directory_inspect.calx');
	const cases = calx.slice(calx.indexOf('fn release_texts()'), calx.indexOf('for (bad, why) in bad_licenses'));
	const good = JSON.parse(/for good in (\[.*\]) \{/.exec(cases)?.[1] ?? '[]') as string[];
	const bad = [...cases.matchAll(/^\s*\((?:String\()?"([^"]*)"\)?, "/gm)].map((m) => m[1]);
	assert.ok(good.length > 7 && bad.length > 26, `${good.length} good, ${bad.length} bad`);
	for (const license of good) assert.deepEqual(draftProblems(draft({ license }), ['utility']), [], license);
	for (const license of bad.filter((x) => x.trim())) assert.deepEqual(draftProblems(draft({ license }), ['utility']), [{ field: 'license', kind: 'license' }], license);
	for (const license of ['MIT License', 'Apache 2.0', 'All rights reserved', 'MIT (ISC)', '(MIT OR ISC', 'MIT WITH LicenseRef-x:y']) {
		assert.deepEqual(draftProblems(draft({ license }), ['utility']), [{ field: 'license', kind: 'license' }], license);
	}
	assert.equal(problemLine(STORE_EN, { field: 'license', kind: 'license' }), 'License must be an SPDX expression, such as MIT or Apache-2.0 OR MIT');
	for (const license of ['', '  ', ' MIT ', 'MIT AND (ISC OR (Zlib AND 0BSD+)) OR CC0-1.0']) assert.deepEqual(draftProblems(draft({ license }), ['utility']), [], license);
});

test('the form of a draft waits until the draft is whole, so saving clears none of it', () => {
	const pages: typeof import('next/dist/shared/lib/hooks-client-context.shared-runtime') = createRequire(import.meta.url)(
		'next/dist/server/route-modules/pages/vendored/contexts/hooks-client-context',
	);
	const pagesRouter: typeof import('next/dist/shared/lib/app-router-context.shared-runtime') = createRequire(import.meta.url)(
		'next/dist/server/route-modules/pages/vendored/contexts/app-router-context',
	);
	const router = { value: { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} } as never };
	const query = { value: new URLSearchParams({ id: 'teacup', tab: 'listing' }) as never };
	const whole = draft({ revision: 2, description: '# Long tea' });
	const listed = listedDraftOf({ ...fieldsOf(whole), kind: 'plugin', id: whole.id })!;
	const render = (opened: Map<string, Draft>) => {
		const page = createElement(StudioContext.Provider, { value: { ...STUDIO, projects: projectsOf([], [listed]), drafts: [listed], opened } }, createElement(ProjectStudio));
		const asked = createElement(SearchParamsContext.Provider, query, createElement(pages.SearchParamsContext.Provider, query, page));
		return renderToStaticMarkup(createElement(AppRouterContext.Provider, router, createElement(pagesRouter.AppRouterContext.Provider, router, asked)));
	};
	const waiting = render(new Map());
	assert.ok(waiting.includes('Teacup') && !waiting.includes('<form'), waiting);
	const ready = render(new Map([[whole.id, whole]]));
	assert.ok(ready.includes('<form') && ready.includes('# Long tea'), ready);
	const old = render(new Map([[whole.id, { ...whole, revision: 1 }]]));
	assert.ok(!old.includes('<form'), 'nor does it open on an older revision');
});

test('a plugin another creator owns shows its releases, but no card, preview or media', () => {
	const pages: typeof import('next/dist/shared/lib/hooks-client-context.shared-runtime') = createRequire(import.meta.url)(
		'next/dist/server/route-modules/pages/vendored/contexts/hooks-client-context',
	);
	const pagesRouter: typeof import('next/dist/shared/lib/app-router-context.shared-runtime') = createRequire(import.meta.url)(
		'next/dist/server/route-modules/pages/vendored/contexts/app-router-context',
	);
	const router = { value: { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} } as never };
	const released = (another_owns: boolean) => projectsOf([upload({ state: 'approved', published_at: NOW, another_owns })], [])[0];
	const render = (p: ReturnType<typeof released>, tab: string) => {
		const query = { value: new URLSearchParams({ id: p.id, tab }) as never };
		const page = createElement(StudioContext.Provider, { value: { ...STUDIO, projects: [p] } }, createElement(ProjectStudio));
		const asked = createElement(SearchParamsContext.Provider, query, createElement(pages.SearchParamsContext.Provider, query, page));
		return renderToStaticMarkup(createElement(AppRouterContext.Provider, router, createElement(pagesRouter.AppRouterContext.Provider, router, asked)));
	};
	const s = STORE_EN.studio;
	assert.ok(!readsMedia(released(true)) && readsMedia(released(false)));
	for (const tab of ['overview', 'preview', 'media', 'listing']) {
		const html = render(released(true), tab);
		assert.ok(html.includes(s.anotherOwns) && html.includes('>v1.0.0<'), html);
		for (const owners of ['preview', `>${s.storeCard}<`, `>${s.tabs.media}<`, `>${s.tabs.listing}<`, `>${s.takeOut}<`]) assert.ok(!html.includes(owners), `${tab}: ${owners}`);
	}
	const mine = render(released(false), 'overview');
	assert.ok(mine.includes(`>${s.storeCard}<`) && mine.includes(`>${s.tabs.preview}<`) && mine.includes('card-preview') && !mine.includes(s.anotherOwns), mine);
	// With only a draft there's no release to say it, so the draft does.
	const drafted = (another_owns: boolean) => projectsOf([], [listedDraftOf({ id: 'teacup', name: 'Teacup', kind: 'plugin', revision: 1, updated: NOW, another_owns })!])[0];
	for (const tab of ['overview', 'listing']) {
		const html = render(drafted(true), tab);
		assert.ok(html.includes(s.anotherOwns) && !html.includes(`>${s.tabs.listing}<`) && !html.includes(`>${s.storeCard}<`), `${tab}: ${html}`);
	}
	const own = render(drafted(false), 'overview');
	assert.ok(!own.includes(s.anotherOwns) && own.includes(`>${s.tabs.listing}<`), own);
});

test("a port's form starts with the publisher as its maintainer", () => {
	// Next's server testing helpers install a require hook. Depending on test order,
	// useRouter can read the shared context or the Pages runtime's copy.
	const pages: typeof import('next/dist/shared/lib/app-router-context.shared-runtime') = createRequire(import.meta.url)(
		'next/dist/server/route-modules/pages/vendored/contexts/app-router-context',
	);
	const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
	const render = (initial: Draft, publisher: string) => {
		const form = createElement(StudioContext.Provider, { value: { ...STUDIO, publisher } }, createElement(DraftForm, { initial, fixedId: true }));
		const value = { value: router as never };
		return renderToStaticMarkup(createElement(AppRouterContext.Provider, value, createElement(pages.AppRouterContext.Provider, value, form)));
	};
	const shown = (html: string) => /<input name="maintainers"[^>]* value="([^"]*)"/.exec(html)?.[1];
	// kept before drafts named their maintainers
	const old = render(draft({ ...PORT, revision: 1 }), 'Cy');
	assert.equal(shown(old), 'Cy');
	assert.ok(old.includes('maintainers = [&quot;Cy&quot;]'), old);
	assert.ok(!old.includes(STORE_EN.studio.unsaved), 'nothing typed yet');
	const named = render(draft({ ...PORT, maintainers: ['Di', 'Ed'], revision: 1 }), 'Cy');
	assert.equal(shown(named), 'Di, Ed');
	assert.ok(named.includes('maintainers = [&quot;Di&quot;, &quot;Ed&quot;]'), named);
	assert.equal(shown(render(draft({ ...PORT, revision: 1 }), '')), '');
	assert.equal(shown(render(draft({ revision: 1 }), 'Cy')), undefined, 'a plugin has no such field');
});

test('a profile takes https links and an X handle', () => {
	assert.deepEqual(profileProblems({ name: 'Ann', bio: '', website: 'https://example.org', discord: '', x: '@ann_1' }), []);
	assert.deepEqual(
		profileProblems({ name: 'x'.repeat(101), bio: 'x'.repeat(301), website: 'javascript:alert(1)', discord: 'http://discord.gg/x', x: 'no spaces' }).map((p) => p.field),
		['name', 'bio', 'website', 'discord', 'x'],
	);
	const p = emptyProfile();
	for (const field of ['website', 'discord'] as const) assert.deepEqual(profileProblems({ ...p, [field]: 'https://example.org/x?y=1' }), [{ field, kind: 'link' }]);
	for (const field of ['name', 'bio'] as const) assert.deepEqual(profileProblems({ ...p, [field]: 'Ann \u200B' }), [{ field, kind: 'hidden' }]);
	assert.deepEqual(profileProblems({ ...p, bio: 'Tea\nand cups' }), []);
});

test('a refusal marks the field it names', async () => {
	const refusal = (field: string) => new ApiError(400, 'bad_request', `${field} is not valid`, field, "it's blank");
	assert.deepEqual(refusedField(refusal('repository')), { field: 'source' });
	assert.deepEqual(refusedField(refusal('original')), { field: 'upstream' });
	assert.deepEqual(refusedField(refusal('upstream')), { field: 'projectPage' });
	assert.deepEqual(refusedField(refusal('translations.nb.name')), { field: 'name', locale: 'nb' });
	for (const field of ['', 'kind', 'revision', 'toString', 'translations', 'translations.nb', 'translations.fr.name', 'translations.ru.description', 'translations.nb.tags']) assert.equal(refusedField(refusal(field)), null, field);
	assert.equal(refusedField(new TypeError('offline')), null);
	// every field a draft sends has one on the form, but its kind and revision, and translations as a whole
	const sent = [...new Set([...Object.keys(fieldsOf(draft())), ...Object.keys(fieldsOf(draft({ revision: 1 })))])];
	assert.deepEqual(
		sent.filter((field) => !refusedField(refusal(field))).sort(),
		['kind', 'revision', 'translations'],
	);
	for (const field of ['name', 'bio', 'website', 'discord', 'x'] as const) assert.equal(refusedProfileField(refusal(field)), field);
	assert.equal(refusedProfileField(refusal('colour')), null);

	fake([{ error: 'bad_request', message: 'tags is not valid', field: 'tags', reason: "number 2: it's over 24 bytes" }], 400);
	await assert.rejects(saveDraft('tok', draft()), (e: unknown) => {
		assert.ok(e instanceof ApiError);
		assert.deepEqual([e.message, e.field, e.reason, refusedField(e)], ['tags is not valid', 'tags', "number 2: it's over 24 bytes", { field: 'tags' }]);
		return true;
	});
	fake([{ error: 'bad_request', message: 'No.' }], 400);
	await assert.rejects(saveDraft('tok', draft()), (e: unknown) => e instanceof ApiError && e.field === '' && e.reason === '' && refusedField(e) === null);
});

test('performance counts by UTC day, beside the period before', () => {
	const list = [
		upload({ staged_at: NOW, state: 'approved', decided_at: NOW, published_at: NOW }),
		upload({ staged_at: NOW - DAY }),
		upload({ staged_at: NOW - 8 * DAY, state: 'rejected', decided_at: NOW - 8 * DAY }),
		upload({ staged_at: NOW - 30 * DAY }),
	];
	const series = daily(timesOf('uploads', list), 14, NOW);
	assert.equal(series.length, 14);
	assert.deepEqual(series.slice(-2), [1, 1]);
	const { current, previous } = split(series, 7);
	assert.equal(total(current), 2);
	assert.equal(total(previous), 1);
	assert.equal(change(2, 1), 100);
	assert.equal(change(1, 0), null);
	assert.deepEqual(timesOf('approvals', list), [NOW]);
	assert.deepEqual(timesOf('releases', list), [NOW]);
	assert.deepEqual(dates(2, NOW), ['2026-12-13', '2026-12-14']);
});

test("performance leaves out what a plugin's owner before a hand-over uploaded", () => {
	const before = upload({ version: '1.0.0', state: 'approved', decided_at: NOW, published_at: NOW, own_upload: false });
	const own = upload({ version: '1.1.0', sha256: 'b'.repeat(64), staged_at: NOW - 2 * DAY, state: 'approved', decided_at: NOW - DAY, published_at: NOW - DAY });
	const other = upload({ id: 'mug', sha256: 'c'.repeat(64) });
	assert.deepEqual(ownUploads([before, own, other]), [own, other]);
	assert.deepEqual(ownUploads([before, own, other], 'teacup'), [own]);
	const counted = (metric: 'uploads' | 'approvals' | 'releases') => timesOf(metric, ownUploads([before, own], 'teacup'));
	assert.deepEqual([counted('uploads'), counted('approvals'), counted('releases')], [[NOW - 2 * DAY], [NOW - DAY], [NOW - DAY]]);
});

test('the directory activity counts by UTC day, with conversion as downloads per view', () => {
	const today = Math.floor(NOW / DAY);
	const day = (at: number, views: Partial<ActivityDay['views']>, saves: number, downloads: number, id = 'teacup'): ActivityDay => ({
		id,
		day: at,
		views: { search: 0, browse: 0, featured: 0, direct: 0, ...views },
		saves,
		downloads,
	});
	const list = [day(today, { search: 3, direct: 1 }, 2, 1), day(today, { browse: 4 }, 0, 3, 'kettle'), day(today - 1, { featured: 2 }, 1, 0), day(today - 9, { direct: 1 }, 0, 0)];
	assert.deepEqual(dailyActivity(list, viewsOf, 3, NOW), [0, 2, 8]);
	assert.deepEqual(dailyActivity(list, (d) => d.saves, 3, NOW), [0, 1, 2]);
	assert.deepEqual(dailyActivity(list, (d) => d.views.direct, 14, NOW).filter(Boolean), [1, 1]);
	assert.deepEqual(dailyRate([4, 1, 0], [8, 0, 2]), [50, 0, 0]);
	assert.equal(rate(1, 0), null);
	assert.equal(rate(1, 4), 25);
	assert.equal(points(50, 40), 10);
	assert.equal(points(12.34, 10), 2.3);
	assert.equal(points(null, 10), null);
});

test('CSV cells are quoted and never formulas', () => {
	assert.equal(csv(['a', 'b'], [['=1+1', 'x,y'], [3, '"q"']]), `a,b\r\n'=1+1,"x,y"\r\n3,"""q"""\r\n`);
});

test('a project page keeps its ID in the query', () => {
	assert.equal(studioPath('tea cup'), '/plugins/studio/project?id=tea%20cup');
	assert.equal(studioPath('teacup', 'media'), '/plugins/studio/project?id=teacup&tab=media');
});

test('every dictionary has the creator pages in full', () => {
	const keys = (o: object, at = ''): string[] =>
		Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${at}${k}.`) : [`${at}${k}`]));
	const want = keys(STORE_EN.studio).sort();
	for (const d of [STORE_ZH, STORE_JA, STORE_ES, STORE_PT, STORE_NB, STORE_SV] as StoreDict[]) {
		assert.deepEqual(keys(d.studio).sort(), want);
		for (const k of keys(d.studio)) {
			const v = k.split('.').reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], d.studio);
			assert.ok(typeof v === 'string' && v.trim() && !v.includes('—'), k);
		}
	}
});

test('directory categories match the server list', () => {
	const calx = readFileSync(join(process.cwd(), '..', 'src', 'server', 'i18n.calx'), 'utf8');
	const block = calx.slice(calx.indexOf('pub const DIRECTORY_CATEGORIES'));
	const rows = [...block.slice(0, block.indexOf('\n]')).matchAll(/^\s*\(("[^)]*)\),$/gm)].map((m) => JSON.parse(`[${m[1]}]`) as string[]);
	assert.deepEqual(
		CATEGORIES.map((c) => [c.id, c.name.en, c.name.zh, c.name.ja, c.name.es, c.name.pt, c.name.nb, c.name.sv, c.name.de, c.name.pl]),
		rows,
	);
});

test('drafts come from the directory, and anything that is not one is left out', async () => {
	const stored = { id: 'teacup', revision: 3, updated: NOW, kind: 'port', name: 'Teacup', summary: 'Tea.', category: 'utility', tags: ['tea'], repository: 'https://example.invalid/src', original: 'Old Teacup', upstream: 'https://example.invalid/mod', authors: 'Ann, Bo', permission: 'Asked' };
	const sent = fake([{ drafts: [stored, { id: 'Bad ID', revision: 1 }, { id: 'norev' }, 'text', null] }]);
	const list = await drafts();
	assert.equal(sent[0].url, '/api/v1/projects');
	assert.equal('description' in list[0] || 'translations' in list[0], false, 'a listed draft says nothing about the texts it leaves out');
	assert.deepEqual(
		list.map((d) => d.id),
		['teacup'],
	);
	const d = list[0];
	assert.equal(d.port, true);
	assert.equal(d.revision, 3);
	assert.equal(d.updated, NOW * 1000);
	assert.deepEqual([d.source, d.upstream, d.projectPage, d.permission], ['https://example.invalid/src', 'Old Teacup', 'https://example.invalid/mod', 'Asked']);
	assert.deepEqual(d.authors, ['Ann', 'Bo']);
	assert.deepEqual(d.maintainers, [], 'a draft kept before it named its maintainers');
	assert.deepEqual(draftOf({ ...stored, maintainers: 'Cy, Di' })?.maintainers, ['Cy', 'Di']);
	assert.equal(d.homepage, '');
	assert.equal(draftOf({ ...stored, name: 7, tags: ['ok', 3] })?.name, '');
	assert.deepEqual(draftOf({ ...stored, tags: ['ok', 3] })?.tags, ['ok']);
	assert.equal(draftOf([]), null);
});

test('a draft on its own has its long texts', async () => {
	const sent = fake([{ project: { id: 'teacup', revision: 3, updated: NOW, kind: 'plugin', name: 'Teacup', summary: 'Tea.', description: '# Tea', translations: { ja: { name: 'お茶' } } } }]);
	const d = await loadDraft('teacup');
	assert.equal(sent[0].url, '/api/v1/projects/teacup');
	assert.equal(sent[0].init.method, 'GET');
	assert.deepEqual([d.revision, d.description, d.translations], [3, '# Tea', { ja: { name: 'お茶' } }]);
	fake([{ project: null }]);
	await assert.rejects(loadDraft('teacup'), TypeError);
});

test('an opened draft is read again once the list has another', () => {
	const whole = draft({ revision: 1, updated: NOW * 1000, description: '# Tea' });
	const opened = new Map([[whole.id, whole]]);
	const listed = (over: Record<string, unknown> = {}) => listedDraftOf({ ...fieldsOf(whole), kind: 'plugin', id: whole.id, revision: 1, updated: NOW, ...over });
	assert.equal(wholeOf(listed(), opened), whole);
	assert.equal(wholeOf(listed(), new Map()), null, 'not opened yet');
	assert.equal(wholeOf(listed({ id: 'mug' }), opened), null, 'another draft');
	assert.equal(wholeOf(listed({ revision: 2 }), opened), null, 'saved elsewhere');
	assert.equal(wholeOf(listed({ updated: NOW + 60 }), opened), null, 'deleted and made again, at revision 1 too');
	assert.equal(wholeOf(null, opened), null, 'deleted');
});

test('a new draft goes up with its kind, an edit with its revision too, and empty fields clear', async () => {
	const fresh = draft({ homepage: ' ', description: '  ', authors: [] });
	const body = fieldsOf(fresh);
	assert.equal(body.kind, 'plugin');
	assert.equal('revision' in body, false);
	assert.equal(body.homepage, null);
	assert.equal(body.description, null);
	assert.equal(body.authors, null);
	assert.equal(body.calcite, '0.1.0');
	const edited = draft({ revision: 2, port: true, authors: ['Ann', 'Bo'] });
	const edit = fieldsOf(edited);
	assert.equal(edit.revision, 2);
	assert.equal(edit.kind, 'port');
	assert.equal(edit.authors, 'Ann, Bo');

	const sent = fake([{ project: { id: 'teacup', revision: 1, updated: NOW, kind: 'plugin', name: 'Teacup', summary: 'Tea.' } }]);
	const saved = await saveDraft('tok', fresh);
	assert.equal(saved.revision, 1);
	assert.equal(sent[0].url, '/api/v1/projects/teacup');
	assert.equal(sent[0].init.method, 'PUT');
	assert.equal((sent[0].init.headers as Record<string, string>)['X-Form-Token'], 'tok');
	assert.deepEqual(JSON.parse(String(sent[0].init.body)), body);
	fake([{ project: null }]);
	await assert.rejects(saveDraft('tok', fresh), TypeError);
	fake([{ error: 'revision_conflict', message: 'The draft changed since this page loaded it' }], 409);
	await assert.rejects(saveDraft('tok', edited), (e) => e instanceof ApiError && e.code === 'revision_conflict');
	const removed = fake([{ removed: true }]);
	await removeProject('tok', 'teacup');
	assert.equal(removed[0].url, '/api/v1/projects/teacup');
	assert.equal(removed[0].init.method, 'DELETE');
	const taken = fake([{ withdrawn: true }]);
	await withdrawUpload('tok', 'a'.repeat(64));
	assert.equal(taken[0].url, `/api/v1/uploads/${'a'.repeat(64)}`);
	assert.equal(taken[0].init.method, 'DELETE');
	assert.equal((taken[0].init.headers as Record<string, string>)['X-Form-Token'], 'tok');
	fake([{ error: 'decided', message: 'This release has been reviewed' }], 409);
	await assert.rejects(withdrawUpload('tok', 'a'.repeat(64)), (e) => e instanceof ApiError && e.code === 'decided');
});

test('the profile comes from the directory as text', async () => {
	const sent = fake([{ profile: { name: 'Ann', bio: 7, website: 'https://example.invalid', x: 'ann' } }]);
	assert.deepEqual(await profile(), { name: 'Ann', bio: '', website: 'https://example.invalid', discord: '', x: 'ann' });
	assert.equal(sent[0].url, '/api/v1/profile');
	assert.deepEqual(profileOf(null), { name: '', bio: '', website: '', discord: '', x: '' });
	const put = fake([{ profile: { name: 'Bo', bio: '', website: '', discord: '', x: '' } }]);
	const p = { name: 'Bo', bio: '', website: '', discord: '', x: '' };
	assert.deepEqual(await saveProfile('tok', p), p);
	assert.equal(put[0].init.method, 'PUT');
	assert.deepEqual(JSON.parse(String(put[0].init.body)), p);
});

test('a bundle upload sends its release notes and Git tag in the query', async () => {
	const sent = fake([{ upload: { id: 'teacup', version: '1.0.0', sha256: 'a'.repeat(64), state: 'pending' } }], 202);
	await uploadBundle('t', new Blob(['x']), { notes: ' Fixes spawns.\nAnd kettles. ', tag: 'v1.0.0' });
	await uploadBundle('t', new Blob(['x']), { notes: ' ', tag: '' });
	assert.match(sent[0].url, /\/uploads\?notes=Fixes\+spawns\.%0AAnd\+kettles\.&tag=v1\.0\.0$/);
	assert.match(sent[1].url, /\/uploads$/);
	assert.equal(sent[0].init.method, 'POST');
});

test('a draft form undoes its last change and reverts to the saved draft', () => {
	const saved = { name: 'Teacup', summary: 'Tea.' };
	let e = editsOf(saved);
	assert.equal(isDirty(e), false);
	assert.equal(canUndo(e), false);
	assert.equal(undoEdit(e), e);
	assert.equal(revertEdits(e), e, 'nothing to revert');
	e = withEdit(e, 'name', { name: 'Teacu', summary: 'Tea.' });
	e = withEdit(e, 'name', { name: 'Teacups', summary: 'Tea.' });
	e = withEdit(e, 'summary', { name: 'Teacups', summary: 'Cups.' });
	assert.equal(isDirty(e), true);
	assert.deepEqual(currentOf(undoEdit(e)), { name: 'Teacups', summary: 'Tea.' });
	assert.deepEqual(currentOf(undoEdit(undoEdit(e))), saved, 'typing on in one field is one step');
	assert.equal(isDirty(undoEdit(undoEdit(e))), false);
	const reverted = revertEdits(e);
	assert.deepEqual(currentOf(reverted), saved);
	assert.equal(isDirty(reverted), false);
	assert.deepEqual(currentOf(undoEdit(reverted)), currentOf(e), 'a revert can be undone');
	let long = editsOf(0);
	for (let i = 1; i <= 2 * EDITS_MAX; i++) long = withEdit(long, i % 2 ? 'a' : 'b', i);
	assert.equal(long.steps.length, EDITS_MAX);
	assert.equal(currentOf(long), 2 * EDITS_MAX);
});

test('a draft carries its commands and trailer into the table and back', () => {
	const cats = ['utility'];
	const shown = draft({ commands: ['/home set <name>', '/home <name>'], trailer: 'https://example.org/trailer' });
	assert.deepEqual(draftProblems(shown, cats), []);
	assert.match(directoryToml(shown), /\ncommands = \["\/home set <name>", "\/home <name>"\]\ntrailer = "https:\/\/example.org\/trailer"\n/);
	assert.deepEqual(draftProblems(draft({ commands: Array.from({ length: 17 }, (_, i) => `/c${i}`) }), cats), [{ field: 'commands', kind: 'commands', max: 16 }]);
	for (const c of ['home', '/ home', `/${'x'.repeat(128)}`]) assert.deepEqual(draftProblems(draft({ commands: [c] }), cats), [{ field: 'commands', kind: 'format' }], c);
	for (const t of [
		'http://example.org/trailer',
		'https://example.org',
		'https://example.org/video.zip',
		'https://example.org/watch?v=1',
		'https://example.org/watch#t',
		'https://example.org:8443/trailer',
		'https://user@example.org/trailer',
		'https://localhost/trailer',
		'https://example..org/trailer',
		'https://example.org/a%zz',
		'https://example.org/a%2',
		'https://example.org/a b',
		`https://example.org/${'a'.repeat(240)}`,
	]) {
		assert.deepEqual(draftProblems(draft({ trailer: t }), cats), [{ field: 'trailer', kind: 'link' }], t);
		assert.equal(isPageLink(t), false, t);
	}
	for (const t of ['https://example.org/trailer', 'https://www.example.org/watch%20it/a-b_c~d', `https://example.org/${'a'.repeat(236)}`]) {
		assert.ok(isPageLink(t), t);
		assert.deepEqual(draftProblems(draft({ trailer: t }), cats), [], t);
	}
	assert.deepEqual(linesOf(' /a\n\n/b \n/a'), ['/a', '/b']);
	const body = fieldsOf(shown);
	assert.deepEqual([body.commands, body.trailer], [shown.commands, shown.trailer]);
	assert.deepEqual([fieldsOf(draft()).commands, fieldsOf(draft()).trailer], [null, null]);
	const back = draftOf({ id: 'teacup', revision: 1, commands: ['/a', 3], trailer: 'https://example.org/trailer' });
	assert.deepEqual([back?.commands, back?.trailer], [['/a'], 'https://example.org/trailer']);
});

test('the publishing page lists the stdio agent, the tools and no placeholder tools', () => {
	const html = renderToStaticMarkup(createElement(StudioContext.Provider, { value: STUDIO }, createElement(Publishing)));
	assert.ok(html.includes('value="calx build src/directory/agent.calx -o build/directory-agent"'), html);
	for (const t of MCP_TOOLS) assert.ok(html.includes(`<code>${t.name}</code>`), t.name);
	assert.ok(html.includes('<small> stdio only</small>'), html);
	assert.ok(!html.includes('list_uploads') && !html.includes('Not yet'), html);
	assert.ok(/<button type="button" class="action" disabled="">New key<\/button>/.test(html), html);
});

test('a creator key shows when it was made, and an upload a short hash', () => {
	const key = renderToStaticMarkup(createElement(StudioContext.Provider, { value: STUDIO }, createElement(KeyRow, { k: { id: 'k'.repeat(43), created: 60 }, reload: async () => {} })));
	assert.ok(!key.includes('k'.repeat(43)), key);
	assert.ok(key.includes('Jan 1, 1970, 00:01 UTC'), key);
	const shown = (u: Upload) => renderToStaticMarkup(createElement(StudioContext.Provider, { value: STUDIO }, createElement(ReleaseRow, { u, name: 'Teacup' })));
	const row = shown(upload({ sha256: 'c'.repeat(64) }));
	assert.ok(row.includes('>Withdraw</button>'), row);
	for (const state of ['approved', 'rejected'] as const) assert.ok(!shown(upload({ state })).includes('Withdraw'), state);
	assert.ok(row.includes(`<summary><code>${'c'.repeat(12)}</code></summary>`), row);
	assert.ok(!row.includes(`<code>${'c'.repeat(64)}</code>`), row);
	assert.ok(row.includes('Teacup v1.0.0'), row);
});

test('a Norwegian developer key shows its creation time in Oslo', () => {
	const k = { id: 'k'.repeat(43), created: Date.parse('2026-12-24T13:36:00Z') / 1000 };
	const row = createElement(StudioContext.Provider, { value: STUDIO }, createElement(KeyRow, { k, reload: async () => {} }));
	const store = createElement(StoreProvider, { d: STORE_NB, categories: [] }, row);
	const norwegian = { locale: 'nb' as const, dict: CLIENT_NB, children: store };
	const html = renderToStaticMarkup(createElement(LocaleProvider, norwegian));
	assert.match(html, /Opprettet 24\. des\. 2026.*14:36 CET/);
});

test('a release or a whole plugin goes out of the store by its own address, and asking changes nothing', async () => {
	const removal = { versions: ['1.1.0'], uploads: [], needed_by: [], offered: '1.0.0' };
	const sent = fake([{ removal }, { removal }, { removal }, { removal }]);
	const sha = 'a'.repeat(64);
	assert.deepEqual(await removalOf('teacup', sha), removal);
	await removalOf('teacup');
	await takeOut('tok', 'teacup', sha);
	await takeOut('tok', 'teacup');
	assert.deepEqual(
		sent.map((s) => [s.init.method, s.url]),
		[
			['GET', `/api/v1/ids/teacup/removal/${sha}`],
			['GET', '/api/v1/ids/teacup/removal'],
			['POST', `/api/v1/ids/teacup/removal/${sha}`],
			['POST', '/api/v1/ids/teacup/removal'],
		],
	);
	assert.equal((sent[2].init.headers as Record<string, string>)['X-Form-Token'], 'tok');
});

test('the question before it names what needs it, what is offered then and that it is for good', () => {
	const r = { versions: ['1.1.0'], uploads: ['1.2.0', '1.3.0'], needed_by: [{ id: 'a', name: 'Kettle' }, { id: 'b', name: '<b>Tray</b>' }], offered: '1.0.0' };
	const shown = (over: Partial<Removal>, whole: boolean) => renderToStaticMarkup(createElement(RemovalNotes, { r: { ...r, ...over }, whole }));
	const one = shown({ uploads: [] }, false);
	assert.ok(one.includes('These plugins need it: Kettle, &lt;b&gt;Tray&lt;/b&gt;.') && one.includes('The store then offers v1.0.0.') && one.includes('can’t be undone'), one);
	assert.ok(shown({ offered: null, uploads: [], needed_by: [] }, false).includes('The store then has no version of it.'));
	const all = shown({ offered: null, needed_by: [] }, true);
	assert.ok(all.includes('v1.2.0, v1.3.0') && !all.includes('then has no version') && !all.includes('need it'), all);
});

test('a release its owner took out says so, and only one in the store can be taken out', () => {
	const shown = (over: Partial<Upload>) => renderToStaticMarkup(createElement(StudioContext.Provider, { value: STUDIO }, createElement(ReleaseRow, { u: upload(over), name: 'Teacup' })));
	const live = shown({ state: 'approved', published_at: NOW });
	assert.ok(live.includes('>Take out of the store<'), live);
	const out = shown({ state: 'approved', published_at: NOW, revoked_at: NOW, by_creator: true });
	assert.ok(out.includes('>Taken out<') && !out.includes('>Take out of the store<') && !out.includes('>Revoked<'), out);
	assert.ok(!shown({ state: 'pending' }).includes('>Take out of the store<'));
	const handed = shown({ state: 'approved', published_at: NOW, another_owns: true });
	assert.ok(handed.includes('>Published<') && !handed.includes('>Take out of the store<'), handed);
	assert.ok(shown({ state: 'pending', another_owns: true }).includes('>Withdraw</button>'), 'their own upload in review is still theirs to withdraw');
	const of = (us: Partial<Upload>[]) => projectsOf(us.map((u) => upload(u)), [])[0];
	assert.ok(ownedByAnother(of([{ another_owns: true }])) && !ownedByAnother(of([{}])));
	const states = (us: Partial<Upload>[]) => projectsOf(us.map((u, i) => upload({ state: 'approved', published_at: NOW - i, sha256: String(i), staged_at: NOW - i, ...u })), []).map((p) => p.status);
	assert.deepEqual(states([{ revoked_at: NOW, by_creator: true }]), ['taken_out']);
	assert.deepEqual(states([{ revoked_at: NOW, by_creator: true }, {}]), ['live']);
	assert.deepEqual(states([{ revoked_at: NOW }]), ['revoked']);
});
