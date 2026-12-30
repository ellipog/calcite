import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CLIENT_NB } from '@/lib/i18n/client-nb';
import { LOCALES } from '@/lib/i18n/config';
import { getForumDict } from '@/lib/i18n/forum';
import { getStoreDict } from '@/lib/i18n/store';
import { STORE_EN } from '@/lib/i18n/store-en';
import { LocaleProvider } from '@/components/locale-provider';
import { StoreProvider } from '@/components/store/context';
import { Release } from '@/components/store/admin/reviews';
import { AdminContext } from '@/components/store/admin/shell';
import { WebhookSettings } from '@/components/store/admin/webhooks';
import { INDEX } from '@/lib/store/fixtures/index';
import { AS_OF, NEWEST } from '@/lib/store/fixtures/listings';
import { api, ApiError, decide, decideMedia, DEFAULT_EVENTS, deliveryStatus, EVENT_TYPES, eventFaults, eventLabel, findListed, listed, moveTo, pendingMedia, placeOf, revoke, saveFeatured, shelfFaults, signInTo, takeDown, formatTimestamp, type ReleaseDetails, type Webhooks } from './admin';
import type { ForumMode } from './forum-status';
import type { Shelf, StoreEvent } from './listing';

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

const shelf = (over: Partial<Shelf> = {}): Shelf => ({ title: { en: 'Top' }, items: ['a', 'b'], ranked: true, ...over });

test('event labels come from the dictionary, unknown types show as sent', () => {
	const store = { d: STORE_EN, forum: getForumDict('en') };
	assert.equal(eventLabel(store, 'project.updated'), 'Owner changed or release withdrawn');
	assert.equal(eventLabel(store, 'review.requested'), 'Approval required');
	assert.equal(eventLabel(store, 'something.new'), 'something.new');
	assert.ok(EVENT_TYPES.includes('forum.reported'));
	assert.deepEqual(DEFAULT_EVENTS, ['project.created', 'project.updated', 'release.created', 'release.updated', 'review.requested']);
});

test('every dictionary labels every event type', () => {
	for (const locale of LOCALES) {
		const store = { d: getStoreDict(locale), forum: getForumDict(locale) };
		for (const t of EVENT_TYPES) {
			const label = eventLabel(store, t);
			assert.ok(label && label !== t, locale + ' ' + t);
		}
		assert.equal(eventLabel(store, 'forum.reported'), store.forum.forumReported);
	}
});

test('webhooks hide report controls and history while off without changing saved subscriptions', () => {
	const d = getStoreDict('nb');
	const forum = getForumDict('nb');
	const admin = { token: 'tok', version: 0, pending: [], reloadPending: async () => {}, run: async () => true, fail: () => {}, busy: false };
	const mixed = { id: 1, name: 'Mixed', url: 'https://example.org/mixed', events: ['project.created', 'forum.reported'], paused: false, created_at: 1 };
	const hooks = [mixed, { ...mixed, id: 2, name: 'Reports', url: 'https://example.org/reports', events: ['forum.reported'], paused: true }];
	const report = { id: 'evt_1', type: 'forum.reported', created: 1, data: { plugin: 'sample', thread: 42, post: 85, count: 3 } };
	const failed = { hook: mixed.id, hook_name: mixed.name, event: report.id, type: report.type, attempts: 1, status: 503, due: null, last_at: 1, retry: true };
	const data = { hooks, deliveries: [failed], events: [report] };
	const saved = structuredClone(data);
	const render = (forumMode: ForumMode, webhooks: Webhooks = data) => {
		const settings = createElement(WebhookSettings, { data: webhooks, reload: async () => {} });
		const store = createElement(StoreProvider, { d, forum, forumMode, categories: [] }, createElement(AdminContext.Provider, { value: admin }, settings));
		const norwegian = { locale: 'nb' as const, dict: CLIENT_NB, children: store };
		return renderToStaticMarkup(createElement(LocaleProvider, norwegian));
	};

	for (const forumMode of ['off', 'on', 'read_only'] as const) {
		const html = render(forumMode);
		const inputs = [...html.matchAll(/<input [^>]*name="events"[^>]*value="([^"]+)"/g)];
		assert.deepEqual(inputs.map((m) => m[1]), forumMode === 'off' ? EVENT_TYPES.filter((t) => t !== 'forum.reported') : EVENT_TYPES);
		assert.deepEqual(inputs.filter((m) => m[0].includes('checked')).map((m) => m[1]), DEFAULT_EVENTS);
		assert.ok(html.includes('https://example.org/reports') && html.includes(d.admin.resume));
		if (forumMode === 'off') {
			assert.ok(html.includes('<small>' + d.admin.types['project.created'] + '</small>'));
			assert.ok(html.includes(d.admin.noDeliveries) && html.includes(d.admin.noEvents));
			assert.ok(!html.includes(forum.forumReported) && !html.includes('sample') && !html.includes(d.admin.retry));
			continue;
		}
		assert.ok(html.includes(d.admin.types['project.created'] + ', ' + forum.forumReported));
		assert.ok(html.includes('<b>Mixed</b> ' + forum.forumReported) && html.includes(d.admin.retry));
		assert.ok(html.includes('href="/nb/forums/42?post=85#post-85"'));
		assert.ok(html.includes(forum.forumReported + ' #85'));
		assert.ok(html.includes('sample · ' + forum.reportCount + ' 3'));
	}

	const release = { id: 'evt_2', type: 'release.created', created: 2, data: { plugin: 'example', version: '1.3' } };
	const history = render('off', { hooks, deliveries: [failed, { ...failed, event: release.id, type: release.type }], events: [report, release] });
	assert.ok(history.includes('<b>Mixed</b> ' + d.admin.types['release.created']) && history.includes(d.admin.retry));
	assert.ok(history.includes('example v1.3') && !history.includes(forum.forumReported));
	assert.deepEqual(data, saved);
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

test('a shelf needs a title and 1 to 24 plugins, and translations are optional', () => {
	const { title, items } = { title: STORE_EN.admin.problems.title, items: STORE_EN.admin.problems.items.replace('{n}', '24') };
	assert.equal(shelfFaults(STORE_EN, shelf()), null);
	assert.equal(shelfFaults(STORE_EN, shelf({ title: { en: 'Top', ja: '' } })), null);
	assert.deepEqual(shelfFaults(STORE_EN, shelf({ title: { en: ' ', ja: 'トップ' } })), { title });
	assert.deepEqual(shelfFaults(STORE_EN, shelf({ items: [] })), { items });
	assert.deepEqual(shelfFaults(STORE_EN, shelf({ items: Array.from({ length: 25 }, (_, i) => `p${i}`) })), { items });
});

test("a refusal's field says which shelf it's about", () => {
	assert.equal(placeOf('shelves.3'), 3);
	assert.equal(placeOf('event'), 'event');
	for (const field of ['', 'shelves', 'shelves.x', 'shelves.1.title']) assert.equal(placeOf(field), null, field);
});

test('saving sends no empty translations, and when it was read', async () => {
	let sent: unknown;
	globalThis.fetch = (async (_url: string, init: RequestInit) => {
		sent = JSON.parse(init.body as string);
		return Response.json({ changed: true, set_at: 9 });
	}) as typeof fetch;
	assert.equal(await saveFeatured('tok', { shelves: [shelf({ title: { en: ' Top ', ja: ' ', nb: 'Topp' } })], event: null, set_at: 8 }), 9);
	assert.deepEqual(sent, { shelves: [{ title: { en: 'Top', nb: 'Topp' }, items: ['a', 'b'], ranked: true }], event: null, set_at: 8 });
});

test('plugins and mod ports are found by name, creator or ID', async () => {
	globalThis.fetch = (async (url: string) => {
		const path = url.replace('/api/v1', '');
		if (path.startsWith('/publishers/')) return Response.json({ publisher: { provider: 'github', account_id: path.split('/').at(-1) }, login: `login-${path.split('/').at(-1)}`, profile: {} });
		return Response.json({ as_of: AS_OF, listings: NEWEST, next: null });
	}) as typeof fetch;
	const all = await listed(STORE_EN, 'en');
	const ids = (q: string) => findListed(all, q).map((p) => p.project.id);
	const port = all.find((p) => p.project.tab === 'ports')!;
	const plugin = all.find((p) => p.project.tab === 'plugins')!;
	assert.equal(ids('').length, Math.min(all.length, 50));
	for (const p of [port, plugin]) {
		assert.equal(ids(p.project.id.toUpperCase())[0], p.project.id, 'by ID');
		assert.ok(ids(p.project.name).includes(p.project.id), 'by name');
		assert.ok(ids(p.creator).includes(p.project.id), 'by creator');
	}
	assert.deepEqual(ids(`${port.project.id} nobody-made-this`), [], 'every word');
});

const jam = (over: Partial<StoreEvent> = {}): StoreEvent => ({ title: { en: 'Jam' }, starts: '2026-12-01', ends: '2026-12-14', art: null, entries: ['a'], placement: 'feature', ...over });

test('saving shelves and events sends only title languages the directory accepts', async () => {
	let sent: unknown;
	globalThis.fetch = (async (_url: string, init: RequestInit) => {
		sent = JSON.parse(init.body as string);
		return Response.json({ changed: true, set_at: 9 });
	}) as typeof fetch;
	const title = { en: 'Jam', ru: 'Reader only', pl: ' Konkurs ', ja: '大会' };
	await saveFeatured('tok', { shelves: [shelf({ title })], event: jam({ title }), set_at: 8 });
	const expected = { en: 'Jam', pl: 'Konkurs', ja: '大会' };
	assert.deepEqual(sent, { shelves: [shelf({ title: expected })], event: jam({ title: expected }), set_at: 8 });
});

test('event checks catch each limit', () => {
	const wrong = (over: Partial<StoreEvent>) => Object.keys(eventFaults(STORE_EN, jam(over)) ?? {});
	assert.deepEqual(wrong({}), []);
	assert.deepEqual(wrong({ art: 'https://media.example.invalid/ice.webp', starts: '2026-12-14' }), [], 'art, and one day');
	assert.deepEqual(wrong({ starts: '' }), ['dates']);
	assert.deepEqual(wrong({ ends: '2026-11-30' }), ['dates']);
	assert.deepEqual(wrong({ starts: '2026-13-01' }), ['dates']);
	assert.deepEqual(wrong({ starts: '2026-02-31' }), ['dates'], 'a day past its month');
	assert.deepEqual(wrong({ ends: '2027-02-29' }), ['dates'], 'February 29 outside a leap year');
	assert.deepEqual(wrong({ ends: '2028-02-29' }), [], 'February 29 in a leap year');
	assert.deepEqual(wrong({ art: 'http://media.example.invalid/x.webp' }), ['art']);
	assert.deepEqual(wrong({ entries: [], title: { en: '' } }), ['title', 'items']);
});

test('moveTo puts one entry at another place', () => {
	assert.deepEqual(moveTo(['a', 'b', 'c'], 0, 1), ['b', 'a', 'c']);
	assert.deepEqual(moveTo(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a']);
	assert.deepEqual(moveTo(['a', 'b', 'c'], 2, 0), ['c', 'a', 'b']);
	assert.deepEqual(moveTo(['a', 'b', 'c'], 1, 1), ['a', 'b', 'c']);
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
