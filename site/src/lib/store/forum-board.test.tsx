import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StoreProvider } from '@/components/store/context';
import { Forum, ModerateAccount, PluginDiscussions, ThreadRow } from '@/components/store/forum';
import { Evidence, Moderation, ReportForm } from '@/components/store/forum-moderation';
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

test('moderation filters link to the specific reply, including after the first page', () => {
	const html = render(<ThreadRow thread={{ ...thread, moderation_post: 112, archived: true, locked: true }} />);
	assert.match(html, /href="\/forums\/9\?post=112#post-112"/);
	assert.ok(html.includes(d.archived) && html.includes(d.locked));
});

test('a report requires a reason and shows the exact report count and escaped original text', () => {
	const props = { post: thread, change: () => {}, pending: false };
	const form = render(<ReportForm {...props} cancel={() => {}} />);
	assert.ok(form.includes(d.reportReason));
	assert.match(form, /<button class="action" disabled/);
	assert.equal(render(<Evidence post={thread} />), '');
	const reports = [{ at: 10, reason: 'Unwanted <img>', title: 'Earlier title', body: '<script>earlier text</script>' }];
	const html = render(<Evidence post={{ ...thread, report_count: 21, reports }} />);
	assert.match(html, /Reports · 21/);
	assert.match(html, /Earlier title/);
	assert.match(html, /Unwanted &lt;img&gt;/);
	assert.match(html, /&lt;script&gt;earlier text&lt;\/script&gt;/);
	assert.doesNotMatch(html, /<script>|<img>|First post/);
});

test('deleted openers keep thread controls, protected authors have no account actions', () => {
	const menu = (fields: Partial<Thread>) => render(<Moderation post={{ ...thread, ...fields }} thread={thread} mine={false} pending={false} change={() => {}} />);
	const active = menu({});
	for (const label of [d.hide, d.block, d.lock, d.hideAll, d.eraseAccount, d.deletePost]) assert.ok(active.includes(label));
	assert.doesNotMatch(active, /<dialog/);
	for (const html of [menu({ deleted: true }), menu({ protected: true })]) {
		assert.ok(html.includes(d.lock));
		assert.ok(!html.includes(d.block) && !html.includes(d.eraseAccount));
	}
	assert.ok(!menu({ deleted: true }).includes(d.deletePost));
	assert.ok(menu({ blocked: true }).includes(d.unblock));
});

test('a reported deletion identifies the author to admins until the report is dismissed', () => {
	const post = { ...thread, deleted: true, reported: true, report_count: 1 };
	const row = render(<ThreadRow thread={post} />);
	assert.ok(row.includes(d.deleted) && row.includes(d.reportedBadge) && row.includes('author #5'));
	const controls = render(<Moderation post={post} thread={post} mine={false} pending={false} change={() => {}} />);
	for (const label of [d.dismiss, d.block, d.hideAll, d.eraseAccount]) assert.ok(controls.includes(label));
	const anonymous = render(<ThreadRow thread={{ ...post, reported: false }} />);
	assert.ok(!anonymous.includes('author #5'));
	assert.ok(!anonymous.includes(d.reportedBadge));
});

test('the ID form asks which account to moderate before offering actions', () => {
	const html = render(<ModerateAccount account={{ ...account, admin: true }} reload={() => {}} />);
	assert.ok(html.includes(d.manageAccount) && html.includes(d.accountId));
	assert.ok(!html.includes(d.eraseAccount) && !html.includes(d.block));
});
