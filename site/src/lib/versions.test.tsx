import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import Page, { generateMetadata } from '@/app/[locale]/minecraft/[version]/page';
import sitemap from '@/app/sitemap';
import { LocaleProvider } from '@/components/locale-provider';
import { hasVersionPage, TARGETS } from '@/lib/downloads';
import { getClientDict } from '@/lib/i18n/client';
import { LOCALES, type Locale } from '@/lib/i18n/config';
import { getVersionsDict } from '@/lib/i18n/versions';
import { fetchMinecraftVersions } from '@/lib/releases';
import { ROOT } from '@/lib/repo';
import { findVersion, noteSections, versionNotes, versionPage } from '@/lib/versions';

const originalFetch = globalThis.fetch;
afterEach(() => {
	globalThis.fetch = originalFetch;
});

const file = TARGETS['linux-x64'].file;
interface Build { tag: string; minecraft: string; title: string; day: string }
const nightly = (day: string, minecraft: string): Build => ({ tag: `nightly-${day}`, minecraft, title: `Calcite nightly ${day} (abc1234) · Minecraft ${minecraft}`, day });
const stable = (version: string, minecraft: string, day: string): Build => ({ tag: `v${version}`, minecraft, title: `Calcite ${version} for Minecraft ${minecraft}`, day });

/** GitHub with these releases, or one that doesn't answer. Those in `bare` have no metadata to read. */
function github(builds: Build[] | null, bare: string[] = [], pages = Infinity) {
	globalThis.fetch = async (input) => {
		const url = String(input);
		if (url.startsWith('https://api.github.com/')) {
			if (!builds) return new Response(null, { status: 503 });
			const page = Number(new URL(url).searchParams.get('page') ?? 1);
			if (page > pages) return new Response(null, { status: 503 });
			return Response.json(
				[...builds].sort((a, b) => b.day.localeCompare(a.day)).slice((page - 1) * 30, page * 30).map((b) => ({
					tag_name: b.tag,
					name: b.title,
					draft: false,
					prerelease: !b.tag.startsWith('v'),
					published_at: `${b.day}T06:00:00Z`,
					created_at: `${b.day}T06:00:00Z`,
					html_url: `https://github.com/ellipog/calcite/releases/tag/${b.tag}`,
					assets: [{ name: 'nightly.json' }, { name: file }],
				})),
			);
		}
		const b = builds?.find(({ tag }) => url.endsWith(`/${tag}/nightly.json`));
		if (!b || bare.includes(b.tag)) return new Response(null, { status: 404 });
		return Response.json({ tag: b.tag, minecraft: b.minecraft, protocol: 779, plugin_api: '1.27.0', commit: 'abc1234', committed: `${b.day}T01:00:00Z`, built: `${b.day}T05:00:00Z`, calx: 'def5678', assets: [{ name: file, size: 20971520, sha256: '' }] });
	};
}

const TODAY = [nightly('2026-12-26', '26.4.1'), stable('1.0.0', '26.4.1', '2026-12-26'), stable('1.0.1', '26.4.1', '2026-12-27'), nightly('2026-12-17', '26.4'), { ...nightly('2026-12-16', '26.4'), tag: '26.4-2026-12-16' }, { ...nightly('2026-12-09', '26.3'), tag: 'nightly-26.3' }];
// The day a version comes out, and once it has a stable release too.
const RELEASE_DAY = [...TODAY, nightly('2027-03-02', '26.5')];
const DAYS_LATER = [...RELEASE_DAY, nightly('2027-03-06', '26.5'), stable('1.10.0', '26.5', '2027-03-06')];

const html = async (version: string, locale: Locale = 'en') =>
	renderToStaticMarkup(
		<LocaleProvider locale={locale} dict={getClientDict(locale)}>
			{await Page({ params: Promise.resolve({ locale, version }) })}
		</LocaleProvider>,
	);
const text = async (version: string, locale?: Locale) =>
	(await html(version, locale)).replace(/<script.*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');
const sitemapUrls = async () => (await sitemap()).filter((e) => e.url.includes('/minecraft/'));

test('there are pages from 26.4.1 on', async () => {
	for (const v of ['26.4.1', '26.4.2', '26.5', '26.10', '27.1', '27.1.3']) assert.equal(hasVersionPage(v), true, v);
	for (const v of ['26.4', '26.3', '26.3.9', '1.21.11', '26', '26.5.0', '26.05', '26.5-rc-1', '../26.5', '']) assert.equal(hasVersionPage(v), false, v);
	github(TODAY);
	assert.deepEqual((await fetchMinecraftVersions())?.versions.map((v) => v.version), ['26.4.1']);
	assert.equal(await findVersion('26.4'), null);
	assert.equal(await findVersion('26.5'), null);
});

test('a version with a nightly and a stable release lists the nightly first', async () => {
	github(TODAY);
	const said = await text('26.4.1');
	assert.match(said, /Minecraft 26\.4\.1 is the newest version Calcite runs/);
	assert.ok(said.indexOf('nightly-2026-12-26') > 0 && said.indexOf('nightly-2026-12-26') < said.indexOf('Stable 1.0.1'));
	assert.match(said, /Earlier stable releases 1\.0\.0/);
	assert.match(said, /upgrade 26\.4\.1/);
	assert.doesNotMatch(said, /update channel|no stable release|Other versions/);
});

test("a new version's first nightly brings its page and its sitemap entry", async () => {
	github(TODAY);
	assert.equal((await sitemapUrls()).length, LOCALES.length);
	github(RELEASE_DAY);
	const entries = await sitemapUrls();
	assert.equal(entries.length, 2 * LOCALES.length);
	const entry = entries.find((e) => e.url === 'https://calcitemc.com/minecraft/26.5');
	assert.equal(entry?.lastModified, '2027-03-02T05:00:00Z');
	assert.equal(entry?.alternates?.languages?.ja, 'https://calcitemc.com/ja/minecraft/26.5');

	const said = await text('26.5');
	assert.match(said, /Minecraft 26\.5 is the newest version Calcite runs/);
	assert.match(said, /no stable release for Minecraft 26\.5 yet/);
	assert.match(said, /update channel nightly.*upgrade 26\.5/);
	assert.match(said, /Other versions Minecraft 26\.4\.1 server/);
	assert.ok((await html('26.5')).includes(`https://github.com/ellipog/calcite/releases/download/nightly-2027-03-02/${file}`));

	const old = await html('26.4.1');
	assert.match(old, /Nightlies are now for Minecraft 26\.5\. The newest stable release, Calcite 1\.0\.1, still runs 26\.4\.1/);
	assert.match(old, /href="\/minecraft\/26\.5"/);
});

test("the page is there while the new nightly's metadata can't be read", async () => {
	github(RELEASE_DAY, ['nightly-2027-03-02']);
	assert.match(await text('26.5'), /nightly-2027-03-02.*no stable release/);
});

test("a stable release counts while its metadata can't be read", async () => {
	github(DAYS_LATER, ['v1.10.0']);
	const said = await text('26.5');
	assert.match(said, /Stable 1\.10\.0/);
	assert.doesNotMatch(said, /update channel|no stable release/);
	assert.match(await text('26.4.1'), /no longer gets new builds/);
});

test('once a new version has a stable release, the old one gets no more builds', async () => {
	github(DAYS_LATER);
	const said = await text('26.5');
	assert.match(said, /nightly-2027-03-06.*Stable 1\.10\.0/);
	assert.doesNotMatch(said, /update channel|no stable release/);

	const old = await html('26.4.1', 'de');
	assert.ok(old.includes(getVersionsDict('de').support.unsupported.replaceAll('{version}', '26.4.1').replaceAll('{newest}', '26.5')));
	assert.match(old, /href="\/de\/minecraft\/26\.5"/);
	assert.doesNotMatch(old, /upgrade 26\.4\.1/);
});

test("an old version keeps its page while GitHub has its last stable release, and then moves to the newest one's", async () => {
	const later = Array.from({ length: 40 }, (_, i) => stable(`1.${11 + i}.0`, '26.5', new Date(Date.UTC(2027, 2, 13 + 7 * i)).toISOString().slice(0, 10)));
	const old = [stable('1.9.0', '26.4.1', '2027-02-27'), stable('1.8.0', '26.4.1', '2027-02-20')];
	github([...old, ...later, nightly('2027-12-20', '26.5')]);
	const versions = (await fetchMinecraftVersions())?.versions;
	assert.deepEqual(versions?.map((v) => [v.version, v.nightly?.tag, v.stable[0].version]), [['26.5', 'nightly-2027-12-20', '1.50.0'], ['26.4.1', undefined, '1.9.0']]);
	assert.equal(versionPage(versions ?? [], '26.4.1')?.support, 'unsupported');

	github([...later, nightly('2027-12-20', '26.5')]);
	assert.deepEqual(await findVersion('26.4.1'), { moved: '26.5' });
	assert.equal(await findVersion('26.6'), null);

	// Its last stable release is on a page of the list that GitHub didn't give.
	github([...old, ...later], [], 1);
	await assert.rejects(findVersion('26.4.1'), /GitHub/);
});

test("when GitHub doesn't answer, the known version stays and no page goes missing", async () => {
	github(null);
	const said = await text('26.4.1');
	assert.match(said, /Minecraft 26\.4\.1 server/);
	assert.doesNotMatch(said, /newest version|new builds/);
	await assert.rejects(findVersion('26.5'), /GitHub/);
	assert.equal((await sitemapUrls()).length, LOCALES.length);
});

test('each language has its own title and a description that a search result shows whole', async () => {
	github([...TODAY, nightly('2027-03-02', '26.10.1')]);
	const titles = new Set<unknown>();
	for (const locale of LOCALES) {
		const m = await generateMetadata({ params: Promise.resolve({ locale, version: '26.10.1' }) });
		assert.match(JSON.stringify(m.title), /26\.10\.1/, locale);
		assert.equal(m.alternates?.canonical, `${locale === 'en' ? '' : `/${locale}`}/minecraft/26.10.1`);
		assert.doesNotMatch(String(m.description), /…$/, locale);
		assert.ok(String(m.description).length > 40, locale);
		titles.add(JSON.stringify(m.title));
		assert.doesNotMatch((await html('26.10.1', locale)).replace(/<script.*?<\/script>/g, ''), /\{(version|newest|stable|n)\}/, locale);
	}
	assert.equal(titles.size, LOCALES.length);
});

test("every language's text fills in the same values", () => {
	const fields = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort();
	const flat = (locale: Locale) => Object.entries(getVersionsDict(locale)).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]] : Object.entries(v as Record<string, string>)));
	const english = flat('en');
	for (const locale of LOCALES) flat(locale).forEach(([key, value], i) => assert.deepEqual(fields(value), fields(english[i][1]), `${locale}: ${key}`));
});

test("a version's file is optional, and each one has something to say", () => {
	assert.equal(versionNotes('26.5'), null);
	assert.deepEqual(noteSections('# Minecraft 26.5\n\n## What changed {#what-changed}\n\n- One\n\n## Missing\n\nTwo\n'), [{ title: 'What changed', body: '- One' }, { title: 'Missing', body: 'Two' }]);
	for (const name of readdirSync(join(ROOT, 'docs/versions'))) {
		const version = name.replace(/\.md$/, '');
		assert.ok(hasVersionPage(version), name);
		const english = versionNotes(version);
		assert.ok(english && english.sections.length > 0, name);
		for (const locale of LOCALES) {
			const notes = versionNotes(version, locale);
			assert.equal(notes?.english, locale === 'en', `${name}, ${locale}`);
			assert.equal(notes?.sections.length, english.sections.length, `${name}, ${locale}`);
			assert.ok(notes?.sections.every((s) => s.title && s.body), `${name}, ${locale}`);
		}
	}
});
