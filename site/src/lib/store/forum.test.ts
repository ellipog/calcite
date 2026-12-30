import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORUM_NB } from '@/lib/i18n/forum-nb';
import { api, ApiError } from './admin';
import { projectPath } from './config';
import { appendPage, filtersFrom, forumError, postParts, postPath, previewText, queryFor, threadPath, threadTitle, validPost, type Thread } from './forum';

const plugins = ['forums', 'general', 'guide', 'release', 'constructor'].map((id) => ({ id, name: id }));
const read = (query: string) => filtersFrom(new URLSearchParams(query), plugins);

test('forum links preserve literal search text and version tags and omit blank fields', () => {
	const q = 'ø + #1 &filter=hidden?';
	const query = queryFor({ q: `  ${q} `, plugin: 'forums', version: '1.2.3+build.4', area: '', kind: 'question', filter: 'solved' });
	assert.ok(query.startsWith('?'));
	assert.deepEqual(read(query), { q, plugin: 'forums', version: '1.2.3+build.4', area: '', kind: 'question', filter: 'solved' });
	assert.equal(queryFor({ q: ' \t ', plugin: '', area: 'guide' }), '?area=guide');
	assert.equal(queryFor(read('')), '');
});

test('a listed plugin takes precedence over an area even when their names coincide', () => {
	for (const { id } of plugins) {
		const filters = read(`?plugin=${id}&area=guide&version=1.0.0`);
		assert.equal(filters.plugin, id);
		assert.equal(filters.area, '');
		assert.equal(filters.version, '1.0.0');
	}
	for (const area of ['general', 'guide', 'release']) {
		const filters = read(`?area=${area}&plugin=unknown&version=1.0.0`);
		assert.equal(filters.area, area);
		assert.equal(filters.plugin, '');
		assert.equal(filters.version, '');
	}
});

test('only supported thread types and filters survive a shared link', () => {
	for (const kind of ['question', 'suggestion', 'discussion', 'comment']) {
		assert.equal(read('?kind=' + kind).kind, kind);
	}
	for (const filter of ['solved', 'unanswered', 'mine', 'following', 'reported', 'hidden', 'blocked']) {
		assert.equal(read('?filter=' + filter).filter, filter);
	}
	assert.equal(queryFor(read('?plugin=__proto__&version=1&area=unknown&filter=all&kind=other&after=123')), '');
});

test('search text and plugin versions are bounded when reading a link', () => {
	const q = 'a'.repeat(200);
	const version = '1.2.3-' + 'x'.repeat(122);
	const filters = read(`?q=${q}b&plugin=forums&version=${version}y`);
	assert.equal(filters.q, q);
	assert.equal(filters.version, version);
	const unicode = '字'.repeat(199) + '🧱';
	assert.equal(read('?q=' + unicode + '!').q, unicode);
});

test('an overlapping page refreshes a thread in place and can be retried without duplicates', () => {
	const first = [{ id: 8, replies: 1 }, { id: 3, replies: 0 }];
	const next = [{ id: 8, replies: 2 }, { id: 5, replies: 1 }];
	const merged = appendPage(first, next);
	assert.deepEqual(merged, [{ id: 8, replies: 2 }, { id: 3, replies: 0 }, { id: 5, replies: 1 }]);
	assert.deepEqual(appendPage(merged, next), merged);
	assert.deepEqual(first, [{ id: 8, replies: 1 }, { id: 3, replies: 0 }]);
});

test('threads require a nonblank title of at most 110 Unicode characters after trimming', () => {
	const title = '🧱'.repeat(110);
	assert.equal(validPost(` ${title} `, 'Hello', true), true);
	assert.equal(validPost(title + '!', 'Hello', true), false);
	assert.equal(validPost(' \t', 'Hello', true), false);
	assert.equal(validPost('', 'Hello', false), true);
});

test('the 4000-character body limit includes surrounding whitespace and counts Unicode code points', () => {
	const body = '🧱'.repeat(4000);
	assert.equal(validPost('', body, false), true);
	assert.equal(validPost('', body + '!', false), false);
	assert.equal(validPost('Hello', ' ' + body, true), false);
	assert.equal(validPost('', body + '\n', false), false);
	assert.equal(validPost('Hello', ' \n\t', true), false);
});

test('forum errors use localized messages and distinguish failed reads from failed saves', () => {
	const d = FORUM_NB;
	for (const [status, message] of [
		[400, d.invalid], [401, d.expired], [403, d.forbidden], [404, d.missing],
		[409, d.changed], [413, d.invalid], [429, d.tooFast],
	] as const) {
		assert.equal(forumError(d, new ApiError(status, '', 'Server detail')), message, String(status));
	}
	for (const error of [new ApiError(503, '', 'Server detail'), new TypeError('Network error')]) {
		assert.equal(forumError(d, error, true), d.unavailable);
		assert.equal(forumError(d, error), d.failed);
	}
});

test('thread links keep the forums plugin reachable and only replies need a post target', () => {
	assert.equal(projectPath('forums'), '/plugins/forums');
	assert.equal(threadPath(42), '/forums/42');
	assert.equal(postPath(42, 42), '/forums/42');
	assert.equal(postPath(42, 85), '/forums/42?post=85#post-85');
});

test('fences consume one surrounding line break and preserve code whitespace and unmatched text', () => {
	const fence = '```';
	const body = 'Before' + fence + '\r\n  const x = 1;\n\n\n' + fence + 'After';
	assert.deepEqual(postParts(body), ['Before', '  const x = 1;\n\n', 'After']);
	assert.equal(previewText(body), 'Before const x = 1; After');
	assert.deepEqual(postParts('a' + fence + 'b'), ['a' + fence + 'b']);
	assert.deepEqual(postParts(fence + 'a\nb' + fence), ['', 'a\nb', '']);
});

test('thread titles use the title, a bounded comment preview or an anonymous placeholder', () => {
	const comment = { title: '', body: '🧱'.repeat(81) } as Thread;
	assert.equal(threadTitle(comment, FORUM_NB), '🧱'.repeat(79) + '…');
	assert.equal(threadTitle({ ...comment, title: 'Help' }, FORUM_NB), 'Help');
	assert.equal(threadTitle({ ...comment, title: 'Help', deleted: true }, FORUM_NB), FORUM_NB.deleted);
});

test('blank padding counts at both ends and the hundredth content line is allowed', () => {
	for (const padded of ['x' + '\n'.repeat(3999), 'x\n\t\n \n\ny', '\n\n\nx', 'x\n\n\n', 'x\n'.repeat(100) + 'x']) {
		assert.equal(validPost('', padded, false), false);
	}
	assert.equal(validPost('', 'x\r\n'.repeat(99) + 'x', false), true);
	assert.equal(validPost('', 'x\n\n\ny', false), true);
});

test('a posting limit gives the local retry date and time, with a fallback for an invalid delay', async (t) => {
	let delay = '3600';
	t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'rate_limited' }, { status: 429, headers: { 'Retry-After': delay } }));
	const before = Date.now();
	const error = await api('POST', '/forum').catch((e) => e);
	assert.ok(error instanceof ApiError && error.retryAt && error.retryAt.getTime() >= before + 3600000);
	const expected = error.retryAt.toLocaleString('nb-NO', { dateStyle: 'short', timeStyle: 'medium' });
	assert.ok(forumError(FORUM_NB, error, false, 'nb-NO').includes(expected));
	delay = 'NaN';
	assert.equal(forumError(FORUM_NB, await api('POST', '/forum').catch((e) => e)), FORUM_NB.tooFast);
});

test('the shared posting limit does not blame an individual contributor', () => {
	const d = FORUM_NB;
	const failure = new ApiError(429, 'forum_full', '');
	assert.equal(forumError(d, failure), d.forumFull);
	assert.notEqual(forumError(d, failure), d.tooFast);
	const retry = new ApiError(429, 'forum_full', '', '', '', new Date(1735900000000));
	assert.ok(forumError(d, retry, false, 'nb-NO').startsWith(d.forumFull + ' '));
});
