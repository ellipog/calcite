import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import Download from '@/app/[locale]/download/page';
import { LocaleProvider } from '@/components/locale-provider';
import { DocPage } from '@/components/site/doc-page';
import { StoreProvider } from '@/components/store/context';
import { docs } from '@/lib/repo';
import { getClientDict } from './client';
import { LOCALES, localePath } from './config';
import { getForumDict, type ForumDict } from './forum';
import { FORUM_EN } from './forum-en';
import { getStoreDict } from './store';
import { STORE_EN } from './store-en';

test('every language has its own forum labels and messages', () => {
	const keys = Object.keys(FORUM_EN).sort() as (keyof ForumDict)[];
	for (const locale of LOCALES) {
		const dict = getForumDict(locale);
		assert.deepEqual(Object.keys(dict).sort(), keys, locale);
		for (const key of keys) {
			if (locale !== 'en' && /[.?]$/.test(FORUM_EN[key])) assert.notEqual(dict[key], FORUM_EN[key], `${locale} ${key}`);
		}
	}
});

test('forum translations preserve posting limits and distinguish replies, drafts and moderation actions', () => {
	for (const locale of LOCALES) {
		const d = getForumDict(locale);
		assert.deepEqual(d.titleLimit.match(/\d+/g), ['110'], locale);
		assert.match(d.tooManyLines, /\b100\b/, locale);
		assert.equal(new Set([d.previous, d.next, d.first]).size, 3, locale);
		assert.notEqual(d.draft, d.notSaved, locale);
		assert.notEqual(d.reportedBadge, d.reported, locale);
		assert.notEqual(d.confirmHide, d.confirmHideAll, locale);
		assert.notEqual(d.confirmDelete, d.confirmErase, locale);
		assert.notEqual(d.confirmDelete, d.confirmAuthorDelete, locale);
		assert.match(d.manageAccount, /GitHub/, locale);
		assert.notEqual(d.manageAccount, d.eraseAccount, locale);
		assert.notEqual(d.blockedDone, d.alreadyBlocked, locale);
		assert.notEqual(d.forumFull, d.tooFast, locale);
		assert.notEqual(d.block, d.unblock, locale);
		assert.notEqual(d.lock, d.unlock, locale);
	}
});

test('threads use the same save action and saved filter as plugins', () => {
	for (const locale of LOCALES) {
		const forum = getForumDict(locale);
		const store = getStoreDict(locale);
		assert.equal(forum.follow, store.card.save, locale);
		assert.equal(forum.following, store.browse.saved, locale);
		assert.notEqual(forum.follow, forum.unfollow, locale);
	}
});

test('docs and downloads link to their forum area in the current language only when forums are enabled', async () => {
	const originalFetch = globalThis.fetch;
	try {
		globalThis.fetch = async () => Response.json([]);
		for (const locale of LOCALES) {
			const forum = getForumDict(locale);
			const doc = docs(locale).find((d) => d.slug === 'start')!;
			const guide = <DocPage locale={locale} doc={doc} />;
			const page = await Download({ params: Promise.resolve({ locale }) });
			for (const [content, area, label] of [[guide, 'guide', forum.guideLink], [page, 'release', forum.releaseLink]] as const) {
				const href = `href="${localePath(locale, `/forums?area=${area}`)}"`;
				for (const forumMode of ['on', 'read_only', 'off'] as const) {
					const html = renderToStaticMarkup(
						<LocaleProvider locale={locale} dict={getClientDict(locale)}>
							<StoreProvider d={STORE_EN} categories={[]} forumMode={forumMode}>{content}</StoreProvider>
						</LocaleProvider>,
					);
					assert.equal(html.includes(href), forumMode !== 'off', `${locale} ${area} ${forumMode}`);
					assert.equal(html.includes(label), forumMode !== 'off', `${locale} ${label} ${forumMode}`);
				}
			}
		}
	} finally {
		globalThis.fetch = originalFetch;
	}
});
