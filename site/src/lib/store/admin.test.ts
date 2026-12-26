import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { STORE_EN, type StoreDict } from '@/lib/i18n/store-en';
import { STORE_ES } from '@/lib/i18n/store-es';
import { STORE_JA } from '@/lib/i18n/store-ja';
import { STORE_NB } from '@/lib/i18n/store-nb';
import { STORE_PT } from '@/lib/i18n/store-pt';
import { STORE_ZH } from '@/lib/i18n/store-zh';
import { Release } from '@/components/store/admin/reviews';
import { AdminContext } from '@/components/store/admin/shell';
import { INDEX } from '@/lib/store/fixtures/index';
import { api, ApiError, decide, decideMedia, DEFAULT_EVENTS, deliveryStatus, EVENT_TYPES, eventLabel, eventLines, eventProblems, move, pendingMedia, problemLines, revoke, shelfProblems, signInTo, takeDown, formatTimestamp, type ReleaseDetails } from './admin';
import type { Shelf, StoreEvent } from './listing';

const title = (t: string) => ({ en: t, zh: t, ja: t, es: t, pt: t });
test('sign-in carries the localized Studio path', () => {
	assert.equal(signInTo('/ja/plugins/studio/performance'), '/api/v1/sign-in?return_to=%2Fja%2Fplugins%2Fstudio%2Fperformance');
});

test('directory requests use the selected page language for error messages', async () => {
	const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
	Object.defineProperty(globalThis, 'document', { configurable: true, value: { documentElement: { lang: 'nb-NO' } } });
	try {
		globalThis.fetch = (async (_url: string, init: RequestInit) => {
			assert.equal(new Headers(init.headers).get('Accept-Language'), 'nb-NO');
			return Response.json({ error: 'denied', message: 'Ingen tilgang.' }, { status: 403 });
		}) as typeof fetch;
		await assert.rejects(api('GET', '/admin/pending'), { message: 'Ingen tilgang.' });
		await assert.rejects(api('POST', '/admin/reviews/abc', 'tok'), { message: 'Ingen tilgang.' });
	} finally {
		if (original) Object.defineProperty(globalThis, 'document', original);
		else Reflect.deleteProperty(globalThis, 'document');
	}
});

test('pending media pages and review decisions use the admin API', async () => {
	const media = { id: 'example', sha256: 'a'.repeat(64), kind: 'trailer' as const, alt: '', width: 1280, height: 720, url: '/preview' };
	const requests: [string, RequestInit][] = [];
	globalThis.fetch = (async (url: string, init: RequestInit) => {
		requests.push([url, init]);
		if (init.method === 'POST') return Response.json({ changed: true });
		return Response.json(requests.length === 1 ? { pending: [media], next: `${media.sha256}/example` } : { pending: [], next: null });
	}) as typeof fetch;
	assert.deepEqual(await pendingMedia(), [media]);
	assert.equal(requests[1][0], `/api/v1/admin/media?after=${media.sha256}%2Fexample&limit=100`);
	await decideMedia('token', media, 'reject', 'Wrong clip');
	assert.equal(requests[2][0], `/api/v1/admin/media/${media.sha256}`);
	assert.equal(new Headers(requests[2][1].headers).get('X-Form-Token'), 'token');
	assert.deepEqual(JSON.parse(requests[2][1].body as string), { id: 'example', decision: 'reject', reason: 'Wrong clip' });
});

test('a decision says whose upload it was and when it was sent, as shown', async () => {
	const sent: [string, RequestInit][] = [];
	globalThis.fetch = (async (url: string, init: RequestInit) => {
		sent.push([url, init]);
		return Response.json({ changed: true });
	}) as typeof fetch;
	await decide('token', { sha256: 'abc', publisher: { provider: 'github', account_id: '1', login: 'someone' }, staged_at: 50 }, { decision: 'approve' });
	assert.equal(sent[0][0], '/api/v1/admin/reviews/abc');
	assert.deepEqual(JSON.parse(sent[0][1].body as string), { decision: 'approve', publisher: { provider: 'github', account_id: '1' }, staged_at: 50 });
});

const shelf = (over: Partial<Shelf> = {}): Shelf => ({ id: 'plugins-top', tab: 'plugins', title: title('Top'), items: ['a', 'b'], ranked: true, ...over });

test('event labels come from the dictionary, unknown types show as sent', () => {
	assert.equal(eventLabel(STORE_EN.admin.types, 'project.updated'), 'Owner changed or release withdrawn');
	assert.equal(eventLabel(STORE_EN.admin.types, 'review.requested'), 'Approval required');
	assert.equal(eventLabel(STORE_EN.admin.types, 'something.new'), 'something.new');
	assert.deepEqual(DEFAULT_EVENTS, ['project.created', 'project.updated', 'release.created', 'release.updated', 'review.requested']);
});

test('every dictionary labels every event type', () => {
	for (const d of [STORE_EN, STORE_ZH, STORE_JA, STORE_ES, STORE_PT, STORE_NB] as StoreDict[]) {
		for (const t of EVENT_TYPES) assert.ok(d.admin.types[t], t);
	}
});

test('a delivery reads as a failed connection, its status, or queued', () => {
	const text = { failed: 'Connection failed', queued: 'Queued' };
	assert.equal(deliveryStatus(0, text), 'Connection failed');
	assert.equal(deliveryStatus(503, text), '503');
	assert.equal(deliveryStatus(null, text), 'Queued');
});

test('store timestamps stay in UTC outside Norwegian Bokmål', () => {
	assert.match(formatTimestamp('sv-SE', 0), /00:00 UTC$/);
	assert.equal(formatTimestamp('en-US', 0), 'Jan 1, 1970, 00:00 UTC');
	assert.match(formatTimestamp('en-US', 1797238800), /^Dec 14, 2026, 09:00 UTC$/);
});

test('Norwegian store timestamps follow Oslo winter and summer time, including date changes', () => {
	assert.match(formatTimestamp('nb-NO', Date.parse('2026-12-24T13:36:00Z') / 1000), /^24\. des\. 2026.*14:36 CET$/);
	assert.match(formatTimestamp('nb-NO', Date.parse('2026-07-15T22:15:00Z') / 1000), /^16\. juli 2026.*00:15 CEST$/);
});

test('shelves within the limits pass', () => {
	assert.deepEqual(shelfProblems([shelf(), shelf({ id: 'ports-top', tab: 'ports' })]), []);
	assert.deepEqual(shelfProblems([shelf({ id: 'a'.repeat(40), title: title('x'.repeat(80)) })]), []);
});

test('shelf checks catch each limit', () => {
	assert.deepEqual(shelfProblems(Array.from({ length: 13 }, (_, i) => shelf({ id: `s${i}` }))), [{ kind: 'shelves', max: 12 }]);
	assert.deepEqual(shelfProblems([shelf({ items: Array.from({ length: 25 }, (_, i) => `p${i}`) })]), [{ kind: 'items', shelf: 0, max: 24 }]);
	assert.deepEqual(shelfProblems([shelf({ items: [] })]), [{ kind: 'items', shelf: 0, max: 24 }]);
	for (const id of ['', '1top', 'Top', 'top_x', 'a'.repeat(41), 'top x']) assert.deepEqual(shelfProblems([shelf({ id })]), [{ kind: 'id', shelf: 0 }], id);
	assert.deepEqual(shelfProblems([shelf(), shelf()]), [{ kind: 'duplicateId', shelf: 1, id: 'plugins-top' }]);
	assert.deepEqual(shelfProblems([shelf({ title: { ...title('Top'), nb: 'x'.repeat(81) } })]), [{ kind: 'title', shelf: 0, locale: 'nb' }]);
	assert.deepEqual(shelfProblems([shelf({ title: { ...title('Top'), ja: '' } })]), [{ kind: 'title', shelf: 0, locale: 'ja' }]);
	assert.deepEqual(shelfProblems([shelf({ title: { ...title('Top'), es: 'x'.repeat(81) } })]), [{ kind: 'title', shelf: 0, locale: 'es' }]);
	assert.deepEqual(shelfProblems([shelf({ title: { ...title('Top'), zh: '字'.repeat(80) } })]), [], 'characters, not bytes');
	assert.deepEqual(shelfProblems([shelf({ items: ['a', 'b', 'a'] })]), [{ kind: 'duplicateItem', shelf: 0, item: 'a' }]);
});

test('shelf problems read as lines naming the shelf', () => {
	const shelves = [shelf({ id: '' }), shelf({ items: ['a', 'a'] })];
	assert.deepEqual(problemLines(STORE_EN, shelves, shelfProblems(shelves)), [
		'Shelf 1: the ID takes lowercase letters, digits and hyphens, starts with a letter, and is at most 40 bytes',
		'plugins-top: a is listed more than once',
	]);
});

const jam = (over: Partial<StoreEvent> = {}): StoreEvent => ({ tab: 'plugins', title: title('Jam'), starts: '2026-12-01', ends: '2026-12-14', art: null, entries: ['a'], placement: 'feature', ...over });

test('event checks catch each limit', () => {
	assert.deepEqual(eventProblems(jam()), []);
	assert.deepEqual(eventProblems(jam({ art: 'https://media.example.invalid/ice.webp', starts: '2026-12-14' })), [], 'art, and one day');
	assert.deepEqual(eventProblems(jam({ starts: '' })), [{ kind: 'dates' }]);
	assert.deepEqual(eventProblems(jam({ ends: '2026-11-30' })), [{ kind: 'dates' }]);
	assert.deepEqual(eventProblems(jam({ starts: '2026-13-01' })), [{ kind: 'dates' }]);
	assert.deepEqual(eventProblems(jam({ starts: '2026-02-31' })), [{ kind: 'dates' }], 'a day past its month');
	assert.deepEqual(eventProblems(jam({ ends: '2027-02-29' })), [{ kind: 'dates' }], 'February 29 outside a leap year');
	assert.deepEqual(eventProblems(jam({ ends: '2028-02-29' })), [], 'February 29 in a leap year');
	assert.deepEqual(eventProblems(jam({ art: 'http://media.example.invalid/x.webp' })), [{ kind: 'art' }]);
	assert.deepEqual(eventProblems(jam({ entries: [] })), [{ kind: 'items', max: 24 }]);
	assert.deepEqual(eventProblems(jam({ entries: ['a', 'a'] })), [{ kind: 'duplicateItem', item: 'a' }]);
	assert.deepEqual(eventProblems(jam({ title: { ...title('Jam'), nb: '' } })), [{ kind: 'title', locale: 'nb' }]);
	assert.deepEqual(eventProblems(jam({ title: { ...title('Jam'), pt: '' } })), [{ kind: 'title', locale: 'pt' }]);
	assert.deepEqual(eventLines(STORE_EN, eventProblems(jam({ ends: '2026-11-30', entries: [] }))), ['Event: give a start and an end on or after it', 'Event: 1 to 24 plugins']);
});

test('move shifts one entry and stops at either end', () => {
	assert.deepEqual(move(['a', 'b', 'c'], 0, 1), ['b', 'a', 'c']);
	assert.deepEqual(move(['a', 'b', 'c'], 2, -1), ['a', 'c', 'b']);
	assert.deepEqual(move(['a', 'b', 'c'], 0, -1), ['a', 'b', 'c']);
	assert.deepEqual(move(['a', 'b', 'c'], 2, 1), ['a', 'b', 'c']);
});

const realFetch = globalThis.fetch;
afterEach(() => {
	globalThis.fetch = realFetch;
});

test('writes send the form token and JSON; refusals carry the server message', async () => {
	const calls: { url: string; init: RequestInit }[] = [];
	globalThis.fetch = (async (url: string, init: RequestInit) => {
		calls.push({ url, init });
		return new Response(JSON.stringify({ error: 'unchanged', message: 'Already decided.' }), { status: 409 });
	}) as typeof fetch;
	await assert.rejects(api('POST', '/admin/reviews/abc', 'tok', { decision: 'approve' }), (e: unknown) => {
		assert.ok(e instanceof ApiError);
		assert.equal(e.status, 409);
		assert.equal(e.code, 'unchanged');
		assert.equal(e.message, 'Already decided.');
		return true;
	});
	const { url, init } = calls[0];
	assert.equal(url, '/api/v1/admin/reviews/abc');
	assert.equal(init.credentials, 'same-origin');
	assert.deepEqual(init.headers, { 'Content-Type': 'application/json', 'X-Form-Token': 'tok' });
	assert.equal(init.body, '{"decision":"approve"}');

	calls.length = 0;
	globalThis.fetch = (async (url: string, init: RequestInit) => {
		calls.push({ url, init });
		return new Response('{"shelves":[]}', { status: 200 });
	}) as typeof fetch;
	assert.deepEqual(await api('GET', '/featured'), { shelves: [] });
	assert.deepEqual(calls[0].init.headers, {});
	assert.equal(calls[0].init.body, undefined);
});

test('publisher and server text in a release renders as text, never as HTML', () => {
	const bad = '<img src=x onerror=alert(1)>';
	const entry = INDEX.releases.find((r) => r.entry.port)!.entry;
	const r: ReleaseDetails = {
		id: entry.approval.id,
		version: '1.0.0',
		sha256: 'f'.repeat(64),
		state: 'rejected',
		size: 1234,
		route: 'manual',
		ci: null,
		entry: { ...entry, name: `<b>${bad}</b>`, port: { ...entry.port!, upstream: bad, project_page: 'javascript:alert(1)' } },
		notes: [bad, '<script>alert(1)</script>'],
		publisher: { provider: 'github', account_id: '1' },
		staged_at: 0,
		decided_by: { provider: 'github', account_id: '2' },
		decided_at: 60,
		feedback: `<a href="https://evil.invalid">${bad}</a>`,
		official: false,
		published_at: null,
		revoked_at: null,
		release_notes: null,
		tag: null,
		revoked_by: null,
		revoked_reason: null,
		taken_down: false,
		by_creator: false,
	};
	const html = renderToStaticMarkup(createElement(Release, { r, onDone: async () => {} }));
	assert.ok(!html.includes('<img'), html);
	assert.ok(!html.includes('<script'), html);
	assert.ok(!html.includes('<b><img'), html);
	assert.ok(!html.includes('href="https://evil.invalid"'), html);
	assert.ok(!html.includes('href="javascript:'), html);
	assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'), html);
	assert.ok(html.includes('<li>&lt;script&gt;alert(1)&lt;/script&gt;</li>'), html);
	assert.ok(html.includes('<span>Creator</span> <span>Jan 1, 1970, 00:00 UTC</span>'), html);
});

test('a withdrawn release shows how, when, by whom and why, as text', () => {
	const entry = INDEX.releases[0].entry;
	const r: ReleaseDetails = {
		id: entry.approval.id,
		version: '1.0.0',
		sha256: 'e'.repeat(64),
		state: 'approved',
		size: 1234,
		route: 'manual',
		ci: null,
		entry,
		notes: [],
		publisher: { provider: 'github', account_id: '1', login: 'tea-maker' },
		staged_at: 0,
		decided_by: { provider: 'github', account_id: '2' },
		decided_at: 60,
		feedback: null,
		official: false,
		published_at: 120,
		revoked_at: 180,
		revoked_by: { provider: 'github', account_id: '3', login: 'mod-ann' },
		revoked_reason: '<b>Malware</b>',
		taken_down: true,
		by_creator: false,
		release_notes: null,
		tag: null,
	};
	const admin = { token: 'tok', version: 0, pending: [], reloadPending: async () => {}, run: async () => true, fail: () => {}, busy: false };
	const render = (over: Partial<ReleaseDetails>) =>
		renderToStaticMarkup(createElement(AdminContext.Provider, { value: admin }, createElement(Release, { r: { ...r, ...over }, onDone: async () => {} })));
	const gone = render({});
	assert.ok(gone.includes('<dt>Taken down</dt><dd>Jan 1, 1970, 00:03 UTC</dd>'), gone);
	assert.ok(gone.includes('<dt>Withdrawn by</dt><dd>@mod-ann</dd>'), gone);
	assert.ok(render({ revoked_by: { provider: 'github', account_id: '3' } }).includes('<dt>Withdrawn by</dt><dd>Admin</dd>'), 'no login yet');
	assert.ok(gone.includes('<span>@tea-maker</span> <span>Jan 1, 1970, 00:00 UTC</span>') && gone.includes('<dt>Decided by</dt><dd>Admin</dd>'), gone);
	assert.ok(render({ decided_by: { provider: 'github', account_id: '2', login: 'mod-bo' } }).includes('<dt>Decided by</dt><dd>@mod-bo</dd>'), 'with a login');
	assert.ok(!gone.includes('GitHub'), gone);
	assert.ok(gone.includes('<dt>Reason</dt><dd>&lt;b&gt;Malware&lt;/b&gt;</dd>'), gone);
	assert.ok(!gone.includes('>Take down<') && !gone.includes('>Revoke<'), gone);
	assert.ok(!gone.includes('class="verified"'), gone);
	const verified = render({ publisher: { ...r.publisher, verified: true } });
	assert.match(verified, /<span>@tea-maker <svg class="verified" role="img"[^>]*><title>Verified<\/title>/);
	assert.equal(verified.match(/class="verified"/g)?.length, 1, 'beside the publisher and no one else');
	const revoked = render({ taken_down: false, revoked_reason: null });
	assert.ok(revoked.includes('<dt>Revoked</dt>') && !revoked.includes('<dt>Reason</dt>'), revoked);
	assert.ok(revoked.includes('>Take down<') && !revoked.includes('>Revoke<'), revoked);
	const live = render({ revoked_at: null, revoked_by: null, revoked_reason: null, taken_down: false });
	assert.ok(live.includes('>Revoke<') && live.includes('>Take down<'), live);
	const own = render({ taken_down: false, revoked_reason: null, by_creator: true, revoked_by: { provider: 'github', account_id: '1' } });
	assert.ok(own.includes('>Taken out</small>') && own.includes('<dt>Taken out</dt>') && own.includes('<dt>Withdrawn by</dt><dd>Creator</dd>'), own);
	assert.ok(own.includes('>Revoke<') && own.includes('>Take down<'), 'an admin can still withdraw it');
});

test('revoke sends its reason or none, and a takedown always sends one', async () => {
	const bodies: { url: string; body: unknown }[] = [];
	globalThis.fetch = (async (url: string, init: RequestInit) => {
		bodies.push({ url, body: init.body });
		return new Response('{"changed":true}', { status: 200 });
	}) as typeof fetch;
	await revoke('tok', 'abc');
	await revoke('tok', 'abc', 'Broken');
	await takeDown('tok', 'abc', 'Malware');
	assert.deepEqual(bodies, [
		{ url: '/api/v1/admin/revoke/abc', body: '{}' },
		{ url: '/api/v1/admin/revoke/abc', body: '{"reason":"Broken"}' },
		{ url: '/api/v1/admin/takedown/abc', body: '{"reason":"Malware"}' },
	]);
});
