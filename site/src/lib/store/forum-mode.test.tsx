import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { StoreProvider } from '@/components/store/context';
import { ForumLink } from '@/components/store/forum-visibility';
import { STORE_EN } from '@/lib/i18n/store-en';
import { forumMode } from './forum-mode';
import { readForumMode } from './forum-status';

test('only an explicit public forum status enables discussions', async () => {
	for (const status of [null, {}, 'on', { mode: true }, { mode: 'read-only' }, { mode: 'unknown' }]) {
		assert.equal(await readForumMode(async () => status), 'off');
	}
	assert.equal(await readForumMode(async () => { throw new TypeError('offline'); }), 'off');
});

test('the server checks the public status without shared caching and defaults to off without a directory', async (t) => {
	const base = process.env.CALCITE_DIRECTORY_URL;
	const reads: [string, number | false | undefined][] = [];
	let mode = 'on';
	t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
		reads.push([String(url), init.next?.revalidate]);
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
		assert.deepEqual(reads, Array(4).fill(['https://directory.example.invalid/api/v1/forum/status', 0]));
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
