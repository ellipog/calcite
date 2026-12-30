import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import ForumImage from '@/app/[locale]/forums/opengraph-image';
import { StoreProvider } from '@/components/store/context';
import { ForumLink } from '@/components/store/forum-visibility';
import { STORE_EN } from '@/lib/i18n/store-en';
import { forumMode } from './forum-mode';
import { browserForumStatus, readForumMode } from './forum-status';

test('only an explicit public forum status enables discussions', async () => {
	for (const status of [null, {}, 'on', { mode: true }, { mode: 'read-only' }, { mode: 'unknown' }]) {
		assert.equal(await readForumMode(async () => status), 'off');
	}
	assert.equal(await readForumMode(async () => { throw new TypeError('offline'); }), 'off');
});

test('the server checks the public status without shared caching and defaults to off without a directory', async (t) => {
	const base = process.env.CALCITE_DIRECTORY_URL;
	const reads: [string, RequestCache | undefined][] = [];
	let mode = 'on';
	t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
		reads.push([String(url), init.cache]);
		return mode ? Response.json({ mode }) : new Response(null, { status: 404 });
	});
	try {
		delete process.env.CALCITE_DIRECTORY_URL;
		assert.equal(await forumMode(), 'off');
		assert.equal(reads.length, 0);
		process.env.CALCITE_DIRECTORY_URL = 'https://directory.example.invalid/';
		for (const value of ['on', 'read_only', 'off', '']) {
			mode = value;
			assert.equal(await forumMode(), mode || 'off');
		}
		assert.deepEqual(reads, Array(4).fill(['https://directory.example.invalid/api/v1/forum/status', 'no-store']));
	} finally {
		if (base === undefined) delete process.env.CALCITE_DIRECTORY_URL;
		else process.env.CALCITE_DIRECTORY_URL = base;
	}
});

test('docs and downloads start without links and include both areas in read-only mode', () => {
	const links = <>
		<ForumLink locale="nb" area="guide">Guide</ForumLink>
		<ForumLink locale="nb" area="release">Release</ForumLink>
	</>;
	assert.equal(renderToStaticMarkup(links), '');
	assert.equal(renderToStaticMarkup(<StoreProvider d={STORE_EN} categories={[]}>{links}</StoreProvider>), '');
	const html = renderToStaticMarkup(<StoreProvider d={STORE_EN} categories={[]} forumMode="read_only">{links}</StoreProvider>);
	assert.ok(html.includes('href="/nb/forums?area=guide"'));
	assert.ok(html.includes('href="/nb/forums?area=release"'));
});

test('the browser shares a short status check across route changes and never retries a failed check', async (t) => {
	let now = 1000;
	t.mock.method(Date, 'now', () => now);
	const reads: [string, RequestInit][] = [];
	t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
		reads.push([url, init]);
		return reads.length === 1 ? Response.json({ mode: 'on' }) : new Response(null, { status: 503 });
	});
	const check = browserForumStatus();
	assert.deepEqual(await Promise.all([check(), check()]), ['on', 'on']);
	now += 5000;
	assert.equal(await check(), 'on');
	assert.equal(reads.length, 1);
	assert.equal(reads[0][0], '/api/v1/forum/status');
	assert.equal(new Headers(reads[0][1].headers).get('X-Calcite-Forum-Link'), '1');
	assert.equal(reads[0][1].redirect, 'error');
	assert.ok(reads[0][1].signal);
	now += 5000;
	assert.equal(await check(), 'off');
	assert.equal(await check(), 'off');
	assert.equal(reads.length, 2);
});

test('a stalled directory cannot hold the forum status check open', { timeout: 2500 }, async (t) => {
	let attempts = 0;
	t.mock.method(globalThis, 'fetch', (_: string, options: RequestInit) => new Promise((_, reject) => {
		attempts++;
		options.signal?.addEventListener('abort', () => reject(options.signal?.reason));
	}));
	const result = await browserForumStatus()();
	assert.equal(result, 'off');
	assert.equal(attempts, 1);
});

test('the forum share card is not served while discussions are disabled', async (t) => {
	const base = process.env.CALCITE_DIRECTORY_URL;
	t.mock.method(globalThis, 'fetch', async () => Response.json({ mode: 'off' }));
	try {
		process.env.CALCITE_DIRECTORY_URL = 'https://directory.example.invalid/';
		const res = await ForumImage({ params: Promise.resolve({ locale: 'ru' }) });
		assert.equal(res.status, 404);
		assert.equal(res.headers.get('cache-control'), 'no-store');
	} finally {
		if (base === undefined) delete process.env.CALCITE_DIRECTORY_URL;
		else process.env.CALCITE_DIRECTORY_URL = base;
	}
});
