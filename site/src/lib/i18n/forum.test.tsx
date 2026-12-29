import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import Download from '@/app/[locale]/download/page';
import { LocaleProvider } from '@/components/locale-provider';
import { DocPage } from '@/components/site/doc-page';
import { docs } from '@/lib/repo';
import { getClientDict } from './client';
import { LOCALES, localePath } from './config';
import { getForumDict, type ForumDict } from './forum';
import { FORUM_EN } from './forum-en';

test('every language has its own forum labels and messages', () => {
	const keys = Object.keys(FORUM_EN).sort() as (keyof ForumDict)[];
	for (const locale of LOCALES) {
		const dict = getForumDict(locale);
		assert.deepEqual(Object.keys(dict).sort(), keys, locale);
		for (const key of keys) {
			if (locale !== 'en' && FORUM_EN[key].endsWith('.')) assert.notEqual(dict[key], FORUM_EN[key], `${locale} ${key}`);
		}
	}
});

test('forum translations preserve the title limit and distinguish reply navigation and draft states', () => {
	for (const locale of LOCALES) {
		const d = getForumDict(locale);
		assert.deepEqual(d.titleLimit.match(/\d+/g), ['110'], locale);
		assert.equal(new Set([d.previous, d.next, d.first]).size, 3, locale);
		assert.notEqual(d.draft, d.notSaved, locale);
		assert.notEqual(d.reportedBadge, d.reported, locale);
	}
});

test('docs and downloads link to the matching forum area in the current language', async () => {
	const originalFetch = globalThis.fetch;
	try {
		globalThis.fetch = async () => Response.json([]);
		for (const locale of LOCALES) {
			const forum = getForumDict(locale);
			const doc = docs(locale).find((d) => d.slug === 'start')!;
			const guide = renderToStaticMarkup(<DocPage locale={locale} doc={doc} />);
			const page = await Download({ params: Promise.resolve({ locale }) });
			const download = renderToStaticMarkup(<LocaleProvider locale={locale} dict={getClientDict(locale)}>{page}</LocaleProvider>);
			assert.ok(guide.includes(`href="${localePath(locale, '/forums?area=guide')}"`) && guide.includes(forum.guideLink), locale);
			assert.ok(download.includes(`href="${localePath(locale, '/forums?area=release')}"`) && download.includes(forum.releaseLink), locale);
		}
	} finally {
		globalThis.fetch = originalFetch;
	}
});
