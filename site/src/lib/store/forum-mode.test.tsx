import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import ForumImage from '@/app/[locale]/forums/opengraph-image';
import StoreLayout from '@/app/[locale]/plugins/layout';
import { StoreProvider } from '@/components/store/context';
import { ForumLink } from '@/components/store/forum-visibility';
import { STORE_EN } from '@/lib/i18n/store-en';
import { forumMode } from './forum-mode';
import { browserForumStatus } from './forum-status';

test('only an explicit status changes visibility, even after a failed refresh', async (t) => {
	let now = 1000;
	t.mock.method(Date, 'now', () => now);
	let reply: Response | undefined;
	t.mock.method(globalThis, 'fetch', async () => {
		if (!reply) throw new TypeError('offline');
		return reply;
	});
	const check = browserForumStatus();
	const refresh = (response?: Response) => {
		reply = response;
		now += 10_000;
		return check();
	};
	assert.equal(await refresh(), 'off');
	assert.equal(await refresh(Response.json({ mode: 'on' })), 'on');
	for (const status of [null, {}, 'on', { mode: true }, { mode: 'read-only' }, { mode: 'unknown' }]) {
		assert.equal(await refresh(Response.json(status)), 'on');
	}
	assert.equal(await refresh(new Response('bad json')), 'on');
	assert.equal(await refresh(Response.json({ mode: 'read_only' })), 'read_only');
	assert.equal(await refresh(), 'read_only');
	assert.equal(await refresh(Response.json({ mode: 'off' })), 'off');
	assert.equal(await refresh(), 'off');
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

test('the Store layout can be prebuilt without a request or directory lookup', async (t) => {
	const base = process.env.CALCITE_DIRECTORY_URL;
	const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ mode: 'on' }));
	try {
		process.env.CALCITE_DIRECTORY_URL = 'https://directory.example.invalid/';
		const layout = await StoreLayout({ params: Promise.resolve({ locale: 'en' }), children: 'Studio' });
		const html = renderToStaticMarkup(layout);
		assert.ok(html.includes('href="/plugins"'));
		assert.ok(!html.includes('href="/forums"'));
		assert.equal(fetch.mock.callCount(), 0);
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
	assert.equal(await check(), 'on');
	assert.equal(await check(), 'on');
	assert.equal(reads.length, 2);
});

test('the browser allows a slow connection while server checks time out quickly', async (t) => {
	const base = process.env.CALCITE_DIRECTORY_URL;
	const timeouts: number[] = [];
	t.mock.method(AbortSignal, 'timeout', (ms: number) => {
		timeouts.push(ms);
		return AbortSignal.abort(new DOMException('Timed out', 'TimeoutError'));
	});
	t.mock.method(globalThis, 'fetch', async (_: string, options: RequestInit) => {
		options.signal?.throwIfAborted();
		return Response.json({ mode: 'on' });
	});
	try {
		process.env.CALCITE_DIRECTORY_URL = 'https://directory.example.invalid/';
		assert.equal(await browserForumStatus()(), 'off');
		assert.equal(await forumMode(), 'off');
		assert.deepEqual(timeouts, [4000, 750]);
	} finally {
		if (base === undefined) delete process.env.CALCITE_DIRECTORY_URL;
		else process.env.CALCITE_DIRECTORY_URL = base;
	}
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
