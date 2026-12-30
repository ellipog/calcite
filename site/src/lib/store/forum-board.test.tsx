import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StoreProvider } from '@/components/store/context';
import { Forum, PluginDiscussions, ThreadRow } from '@/components/store/forum';
import { Editor } from '@/components/store/forum-editor';
import { FORUM_EN as d } from '@/lib/i18n/forum-en';
import { STORE_EN } from '@/lib/i18n/store-en';
import type { Session } from './admin';
import type { Thread } from './forum';
import type { ForumMode } from './forum-mode';

function render(content: ReactNode, mode: ForumMode = 'on', query = '') {
	return renderToStaticMarkup(
		<StoreProvider d={STORE_EN} categories={[]} forumMode={mode}>
			<AppRouterContext.Provider value={{} as never}>
				<SearchParamsContext.Provider value={new URLSearchParams(query)}>{content}</SearchParamsContext.Provider>
			</AppRouterContext.Provider>
		</StoreProvider>,
	);
}

const board = <Forum plugins={[]} />;
const inline = <PluginDiscussions plugin="lantern" versions={['1.2']} selected="1.2" />;

test('disabled forums leave no board or plugin discussions, read-only forums retain browsing', () => {
	for (const view of [board, inline]) {
		assert.equal(render(view, 'off'), '');
		const html = render(view, 'read_only');
		assert.ok(html.includes(d.readOnly));
		assert.doesNotMatch(html, /sign-in|forum-editor/);
		assert.ok(html.includes('forum-results'));
	}
	const html = render(board);
	assert.ok(html.includes('<h1>' + d.title + '</h1>'));
	assert.ok(!html.includes(d.description));
	assert.ok(render(inline, 'read_only').includes('href="/forums?plugin=lantern"'));
});

test('shared searches count trimmed Unicode code points before mounting a results list', () => {
	for (const q of ['a', '字🧱', ' 🧱🧱 ']) {
		const html = render(board, 'on', new URLSearchParams({ q }).toString());
		assert.ok(html.includes(d.searchMin));
		assert.ok(!html.includes('forum-results'));
	}
	for (const q of ['', '   ', '🧱🧱🧱', '字🧱a']) {
		const html = render(board, 'on', new URLSearchParams({ q }).toString());
		assert.ok(!html.includes(d.searchMin));
		assert.ok(html.includes('forum-results'));
	}
});

test('a blocked-account link does not mount admin controls before the session is known', () => {
	const html = render(board, 'on', 'filter=blocked');
	assert.ok(!html.includes(d.blocked));
	assert.ok(!html.includes(d.unblock));
	assert.doesNotMatch(html, /forum-results|type="search"/);
});

const account: Session = { account: { provider: 'github', account_id: '5' }, form_token: 'token', admin: false, expires: 100 };
const thread: Thread = {
	id: 9, author: { ...account.account, login: 'author' }, developer: false, created_at: 1, edited_at: null,
	title: 'First post', body: 'Before\n```\n<img>\n```\nAfter', area: 'general', plugin: '', version: '', kind: 'question',
	updated_at: 1, replies: 1, solution: null, votes: 0, voted: false, following: false,
};

test('thread and comment previews strip paired fences, escape markup and omit deleted text', () => {
	for (const title of [thread.title, '']) {
		const html = render(<ThreadRow thread={{ ...thread, title }} />);
		assert.match(html, /Before &lt;img&gt; After/);
		assert.doesNotMatch(html, /```|<img>/);
	}
	const deleted = render(<ThreadRow thread={{ ...thread, deleted: true }} />);
	assert.ok(deleted.includes(d.deleted));
	assert.doesNotMatch(deleted, /First post|Before|After/);
});

test('the editor flags whitespace padding and disables saving', () => {
	const edit = (body: string) => render(<Editor account={account} target={{ mode: 'edit', thread: 9, post: { ...thread, body } }} done={() => {}} />);
	for (const body of ['a' + '\n'.repeat(3999), 'a\n \n\t\n \nb', 'a\n'.repeat(100) + 'b']) {
		const html = edit(body);
		assert.ok(html.includes(d.tooManyLines));
		assert.match(html, /<textarea[^>]*aria-invalid="true"/);
		assert.match(html, /<button class="action" disabled/);
	}
	assert.ok(!edit('a\n\n\nb').includes(d.tooManyLines));
});
