import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { STORE_EN, type StoreDict } from '@/lib/i18n/store-en';
import { STORE_ES } from '@/lib/i18n/store-es';
import { STORE_JA } from '@/lib/i18n/store-ja';
import { STORE_PT } from '@/lib/i18n/store-pt';
import { STORE_ZH } from '@/lib/i18n/store-zh';
import { Release } from '@/components/store/admin/reviews';
import { INDEX } from '@/lib/store/fixtures/index';
import { api, ApiError, DEFAULT_EVENTS, deliveryStatus, EVENT_TYPES, eventLabel, eventLines, eventProblems, move, problemLines, shelfProblems, utc, type ReleaseDetails } from './admin';
import type { Shelf, StoreEvent } from './listing';

const title = (t: string) => ({ en: t, zh: t, ja: t, es: t, pt: t });
const shelf = (over: Partial<Shelf> = {}): Shelf => ({ id: 'plugins-top', tab: 'plugins', title: title('Top'), items: ['a', 'b'], ranked: true, ...over });

test('event labels come from the dictionary, unknown types show as sent', () => {
	assert.equal(eventLabel(STORE_EN.admin.types, 'project.updated'), 'Listing changed');
	assert.equal(eventLabel(STORE_EN.admin.types, 'review.requested'), 'Approval required');
	assert.equal(eventLabel(STORE_EN.admin.types, 'something.new'), 'something.new');
	assert.deepEqual(DEFAULT_EVENTS, ['project.created', 'project.updated', 'release.created', 'release.updated', 'review.requested']);
});

test('every dictionary labels every event type', () => {
	for (const d of [STORE_EN, STORE_ZH, STORE_JA, STORE_ES, STORE_PT] as StoreDict[]) {
		for (const t of EVENT_TYPES) assert.ok(d.admin.types[t], t);
	}
});

test('a delivery reads as a failed connection, its status, or queued', () => {
	const text = { failed: 'Connection failed', queued: 'Queued' };
	assert.equal(deliveryStatus(0, text), 'Connection failed');
	assert.equal(deliveryStatus(503, text), '503');
	assert.equal(deliveryStatus(null, text), 'Queued');
});

test('times show in UTC', () => {
	assert.equal(utc('en-US', 0), 'Jan 1, 1970, 00:00 UTC');
	assert.match(utc('en-US', 1797238800), /^Dec 14, 2026, 09:00 UTC$/);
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
	assert.deepEqual(eventProblems(jam({ art: 'http://media.example.invalid/x.webp' })), [{ kind: 'art' }]);
	assert.deepEqual(eventProblems(jam({ entries: [] })), [{ kind: 'items', max: 24 }]);
	assert.deepEqual(eventProblems(jam({ entries: ['a', 'a'] })), [{ kind: 'duplicateItem', item: 'a' }]);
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
	};
	const html = renderToStaticMarkup(createElement(Release, { r, onDone: async () => {} }));
	assert.ok(!html.includes('<img'), html);
	assert.ok(!html.includes('<script'), html);
	assert.ok(!html.includes('<b><img'), html);
	assert.ok(!html.includes('href="https://evil.invalid"'), html);
	assert.ok(!html.includes('href="javascript:'), html);
	assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'), html);
	assert.ok(html.includes('<li>&lt;script&gt;alert(1)&lt;/script&gt;</li>'), html);
	assert.ok(html.includes('GitHub 1 / Jan 1, 1970, 00:00 UTC'), html);
});
