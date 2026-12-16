import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { arrivedFrom, cameFrom, countSave, countView, untracked } from './visits';

const real = { fetch: globalThis.fetch, navigator: globalThis.navigator };

afterEach(() => {
	globalThis.fetch = real.fetch;
	Object.defineProperty(globalThis, 'navigator', { value: real.navigator, configurable: true });
});

function fake(nav: { doNotTrack?: string | null; globalPrivacyControl?: boolean }) {
	const sent: { url: string; init: RequestInit }[] = [];
	globalThis.fetch = (async (url: string, init: RequestInit) => {
		sent.push({ url, init });
		return new Response('{"counted":true}');
	}) as typeof fetch;
	Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true });
	return sent;
}

test('a project page is from where the link that opened it said, once, and otherwise a direct link', () => {
	assert.equal(arrivedFrom(), 'direct');
	cameFrom('search');
	assert.equal(arrivedFrom(), 'search');
	assert.equal(arrivedFrom(), 'direct');
	cameFrom('browse');
	cameFrom('featured');
	assert.equal(arrivedFrom(), 'featured');
});

test('views and saves are sent without cookies', () => {
	const sent = fake({});
	countView('tea-cup', 'featured');
	countSave('tea-cup');
	assert.deepEqual(
		sent.map((s) => s.url),
		['/api/v1/listings/tea-cup/view', '/api/v1/listings/tea-cup/save'],
	);
	assert.equal(sent[0].init.method, 'POST');
	assert.equal(sent[0].init.credentials, 'omit');
	assert.equal(sent[0].init.body, '{"source":"featured"}');
	assert.equal(sent[1].init.body, '{}');
});

test('nothing is sent when the browser asks not to be tracked', () => {
	assert.equal(untracked({ globalPrivacyControl: true }), true);
	assert.equal(untracked({ doNotTrack: '1' }), true);
	assert.equal(untracked({ doNotTrack: '0', globalPrivacyControl: false }), false);
	assert.equal(untracked({ doNotTrack: null }), false);
	const sent = fake({ globalPrivacyControl: true });
	countView('tea-cup', 'search');
	countSave('tea-cup');
	assert.equal(sent.length, 0);
});
