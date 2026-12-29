import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORUM_NB } from '@/lib/i18n/forum-nb';
import { ApiError } from './admin';
import { projectPath } from './config';
import { appendPage, filtersFrom, forumError, postPath, queryFor, threadPath, validPost } from './forum';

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
	for (const filter of ['solved', 'unanswered', 'mine', 'following', 'reported', 'hidden']) {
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
