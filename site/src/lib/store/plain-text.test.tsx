import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LocaleProvider } from '@/components/locale-provider';
import { SiteFooter } from '@/components/site/footer';
import { SiteHeader } from '@/components/site/header';
import { Card } from '@/components/store/card';
import { StoreProvider } from '@/components/store/context';
import { CreatorList, CreatorPage } from '@/components/store/creators';
import { ThreadRow } from '@/components/store/forum';
import { PostText } from '@/components/store/forum-thread';
import { StoreBar } from '@/components/store/header';
import { ProjectPage } from '@/components/store/project';
import { Rich } from '@/components/store/rich';
import { Shop } from '@/components/store/shop';
import { ReleaseHeading, TranslationBar } from '@/components/store/translated';
import { getClientDict } from '@/lib/i18n/client';
import { LOCALES, localePath, type Locale } from '@/lib/i18n/config';
import { getForumDict } from '@/lib/i18n/forum';
import { getStoreDict } from '@/lib/i18n/store';
import { catalogueOf, ymd, type Project } from '@/lib/store/catalogue';
import { creatorsOf, publisherOf } from '@/lib/store/creators';
import { AS_OF, NEWEST, SHELVES } from '@/lib/store/fixtures/listings';
import type { ForumMode } from '@/lib/store/forum-mode';
import type { State } from '@/lib/store/translation';

// What a crawler reads: the page's text with its tags taken out and nothing put in their place.
// "99" beside "4 days ago" was read as "994 days ago" (CAL-3428).

const projects = catalogueOf(NEWEST);

const render = (locale: Locale, content: ReactNode, asOf = ymd(AS_OF), forumMode: ForumMode = 'on') => {
	const routed = (
		<AppRouterContext.Provider value={{} as never}>
			<PathnameContext.Provider value="/plugins">{content}</PathnameContext.Provider>
		</AppRouterContext.Provider>
	);
	return renderToStaticMarkup(
		<LocaleProvider locale={locale} dict={getClientDict(locale)}>
			<StoreProvider d={getStoreDict(locale)} forum={getForumDict(locale)} forumMode={forumMode} asOf={asOf} categories={[]}>
				{routed}
			</StoreProvider>
		</LocaleProvider>,
	);
};

const plain = (html: string) => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

test('the store marks a partial translation and offers the missing language by the notes', () => {
	const ready = { is: 'ready' } as const;
	const ask = { is: 'ask' } as const;
	const sources: Locale[] = ['en', 'zh'];
	const t = getStoreDict('nb').translation;
	const bar = (states: (State | undefined)[], working = false) =>
		plain(render('nb', <TranslationBar sources={sources} states={states} working={working} />));
	assert.equal(bar([ready, ask]), [t.partial, t.rest, t.original].join(' '));
	assert.equal(bar([ready, undefined]), [t.partial, t.original].join(' '), 'the browser cannot translate the other language');
	assert.equal(bar([ready, ready], true), [t.translating, t.original].join(' '));
	assert.equal(bar([ready, ready]), [t.done, t.original].join(' '));
	assert.equal(bar([undefined, undefined]), '');
	assert.equal(bar([ready, { ...ask, failed: true }]), [t.failed, t.rest, t.original].join(' '));

	const heading = (states: (State | undefined)[]) =>
		plain(render('nb', <ReleaseHeading notes={['zh']} progress={{ sources, states, working: false }} />));
	assert.ok(heading([ask, ask]).includes(t.notes));
	assert.ok(heading([ready, ask]).includes(t.notes));
	assert.ok(heading([{ is: 'loading', done: 0.5 }, ask]).includes(t.notes), 'progress for the description belongs at the top');
	assert.ok(heading([ready, { is: 'loading', done: 0.5 }]).includes('50'));
	assert.ok(heading([ready, { ...ask, failed: true }]).includes(t.failed));
	for (const state of [undefined, ready]) assert.equal(heading([ask, state]), getStoreDict('nb').page.releases);
});

/** Every place where two texts touch once the tags between them are gone. A single tag for code,
 *  emphasis, a link or the words only screen readers get can stand in the middle of a sentence. */
const touching = (html: string) =>
	[...html.matchAll(/([^<>]{0,24}[^<>\s])((?:<[^>]*>)+)(?=([^<>\s][^<>]{0,24}))/g)]
		.filter(([, , tags]) => !/^<(?:\/?(?:code|em|strong|a)\b[^>]*|span class="sr-only")>$/.test(tags))
		.map(([, before, , after]) => `${before}|${after}`);

const card = (locale: Locale, project: Project, asOf?: string) => render(locale, <Card project={project} saved={false} onSave={() => {}} />, asOf);

const daysAfter = (day: string, n: number) => ymd(Date.parse(`${day}T00:00:00Z`) / 1000 + n * 86400);

test('a card reads as its downloads, then when it was updated', () => {
	const project = projects.find((p) => p.tab === 'plugins' && p.releases[0].published)!;
	const { published } = project.releases[0];
	const at = (locale: Locale, downloads: number, days: number) => plain(card(locale, { ...project, downloads }, daysAfter(published!, days)));
	assert.match(at('en', 99, 4), / 99 downloads Updated 4 days ago /);
	assert.match(at('en', 1, 1), / 1 download Updated yesterday /);
	assert.match(at('en', 24512, 4), / 24\.5K downloads Updated 4 days ago /);
	// Both forms occur in the Norwegian day unit across versions of ICU.
	assert.match(at('nb', 99, 4), / 99 nedlastinger Oppdatert for 4 (?:døgn|dager) siden /);
	assert.match(at('de', 99, 4), / 99 Downloads vor 4 Tagen aktualisiert /);
	assert.match(at('pl', 99, 4), / Pobrania: 99 Zaktualizowano 4 dni temu /);
	// The number and the age are all that shows.
	const facts = card('en', { ...project, downloads: 99 }, daysAfter(published!, 4)).match(/<div class="facts">.*?<\/div>/)?.[0] ?? '';
	assert.equal(plain(facts.replace(/<span class="sr-only">[^<]*<\/span>/g, '')), '99 4 days ago');
	assert.ok(facts.includes(`<time dateTime="${published}"`), facts);
});

test('the store bar names all three tabs and links back to the forum in the current language', () => {
	for (const locale of LOCALES) {
		const d = getStoreDict(locale);
		const forums = localePath(locale, '/forums');
		const html = render(locale, <PathnameContext.Provider value={`${forums}/42`}><StoreBar /></PathnameContext.Provider>);
		const nav = html.match(/<nav\b.*?<\/nav>/)?.[0] ?? '';
		assert.equal(plain(nav), [d.tabs.plugins, d.creators.title, getForumDict(locale).title].join(' '), locale);
		assert.match(nav, new RegExp(`<a(?=[^>]*aria-current="true")(?=[^>]*href="${forums}")[^>]*>`), locale);
	}
});

test('turning the forum off hides the tab, project link and section, while read-only keeps all three', () => {
	const project = projects[0];
	for (const mode of ['off', 'read_only'] as const) {
		const html = render('en', <><StoreBar /><ProjectPage project={project} publisher={null} description={null} /></>, undefined, mode);
		assert.ok(html.includes('href="/plugins"') && html.includes('href="/plugins/creators"'));
		for (const marker of ['href="/forums"', 'href="#discussions"', 'id="discussions"', `href="/forums?plugin=${project.id}"`, getForumDict('en').readOnly]) {
			assert.equal(html.includes(marker), mode === 'read_only', `${mode}: ${marker}`);
		}
	}
});

test('every plugin links into its own discussions and the forums link back in every language', () => {
	const project = projects[0];
	const contributor = publisherOf({ publisher: { provider: 'github', account_id: '42' }, profile: { name: 'Fern Clerk' } });
	assert.ok(contributor);
	for (const locale of LOCALES) {
		const d = getForumDict(locale);
		const html = render(locale, <ProjectPage project={project} publisher={null} coCreators={[contributor]} description={null} />);
		assert.ok(html.includes('href="' + localePath(locale, '/plugins/creators/github/42') + '"'), locale);
		assert.ok(html.includes('href="#discussions">' + d.discussions + '</a>'), locale);
		assert.ok(html.includes('id="discussions"'), locale);
		assert.ok(html.includes('href="' + localePath(locale, '/forums?plugin=' + project.id) + '"'), locale);
		const row = render(locale, <ThreadRow thread={{
			id: 25, title: '', kind: 'comment', area: '', plugin: project.id, version: '1.0.1',
			author: { provider: 'github', account_id: '42', login: 'Someone' }, developer: true,
			body: '<script>unsafe()</script>', created_at: AS_OF, updated_at: AS_OF, edited_at: null,
			replies: 0, solution: null, voted: false, votes: 0, following: false,
		}} />);
		assert.ok(row.includes('href="' + localePath(locale, '/forums/25') + '"'));
		assert.ok(row.includes('href="' + localePath(locale, '/plugins/' + project.id) + '"'));
		assert.ok(row.includes(d.developer), locale);
		assert.match(row, /&lt;script&gt;unsafe\(\)&lt;\/script&gt;/);
	}
});

test('discussion text keeps literal markup, code blocks and unmatched fences safe', () => {
	const body = 'First\n```<img src="x">``` and then ```unfinished';
	const html = render('en', <PostText body={body} />);
	assert.match(html, /<pre><code>&lt;img src=&quot;x&quot;&gt;<\/code><\/pre>/);
	assert.ok(html.includes('and then ```unfinished'));
	assert.ok(!html.includes('<img'));
});

test('no two texts on a store page touch without its tags, in every language', () => {
	const record = { publisher: { provider: 'github', account_id: '4242' }, login: 'some-one', verified: true, profile: { name: 'Thimble Tram', bio: 'Trams.', website: 'https://example.com', discord: 'https://discord.gg/tram', x: 'tram_x' } };
	const publisher = publisherOf(record);
	assert.ok(publisher);
	const event = { title: { en: 'Jam' }, starts: '2026-12-01', ends: '2026-12-31', placement: 'strip' as const, art: null, entries: projects.map((p) => p.id) };
	const markdown = '# One\n\nTwo **three** `four`.\n\n- five\n- six\n\n1. seven\n\n> eight\n\n| a | b |\n|---|---|\n| 1 | 2 |\n| 3 | 4 |\n\n```\nnine\n```\n\nten';
	const found: string[] = [];
	for (const locale of LOCALES) {
		const pages: [string, ReactNode][] = [
			['header', <SiteHeader key="header" />],
			['footer', <SiteFooter key="footer" locale={locale} />],
			['the store’s bar', <StoreBar key="bar" />],
			['plugins', <Shop key="plugins" tab="plugins" projects={projects} shelves={SHELVES} event={event} />],
			['one ranked shelf', <Shop key="ranked" tab="plugins" projects={projects} shelves={[{ ...SHELVES[0], ranked: true }]} event={null} />],
			['mod ports', <Shop key="ports" tab="ports" projects={projects} shelves={SHELVES} event={null} />],
			['creators', <CreatorList key="creators" creators={creatorsOf(projects).map((c) => ({ ...c, publisher }))} />],
			['a creator', <CreatorPage key="creator" publisher={publisher} projects={projects} />],
			...projects.map((project): [string, ReactNode] => [project.id, <ProjectPage key={project.id} project={project} publisher={publisher} description={<Rich markdown={markdown} />} />]),
		];
		for (const [name, page] of pages) found.push(...touching(render(locale, page)).map((at) => `${locale}, ${name}: ${at}`));
	}
	assert.deepEqual(found, []);
});
