import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIRECTORY_SESSION, readThread } from './forum-detail';

const base = 'https://directory.example.invalid/';
const session = 'Ab_3-'.repeat(8) + 'abc';

test('thread metadata and page visibility forward only the directory session, with no redirects or shared cache', async (t) => {
	const cookies: (string | null)[] = [];
	t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
		assert.equal(url, base + 'api/v1/forum/42?limit=1');
		assert.equal(options.cache, 'no-store');
		assert.equal(options.redirect, 'error');
		cookies.push(new Headers(options.headers).get('cookie'));
		return Response.json({ thread: { id: 42, title: 'Where is the configuration?' } });
	});
	for (const id of ['0', '-1', '0001', '1e2', '1/2', '3?x', '9007199254740992']) {
		assert.equal(await readThread(id, session, base), null);
	}
	assert.equal(await readThread('42', session, ''), null);
	for (const token of [session, undefined, session + '; other=secret', session.slice(1)]) {
		assert.equal((await readThread('42', token, base))?.title, 'Where is the configuration?');
	}
	assert.deepEqual(cookies, [DIRECTORY_SESSION + '=' + session, null, null, null]);
});

test('only a missing or inaccessible thread maps to notFound, an outage is retryable', async (t) => {
	let response = new Response(null, { status: 404 });
	t.mock.method(globalThis, 'fetch', async () => response);
	assert.equal(await readThread('42', undefined, base), null);
	response = new Response(null, { status: 503 });
	await assert.rejects(readThread('42', undefined, base), /unavailable/);
	response = Response.json({ thread: { id: 24 } });
	await assert.rejects(readThread('42', undefined, base), /Invalid forum response/);
});
