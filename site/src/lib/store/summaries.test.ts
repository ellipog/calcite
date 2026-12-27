import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCALES, type Locale } from '@/lib/i18n/config';
import { projectMetadata } from '@/components/store/routes';
import { catalogue, findProject, type Get } from '@/lib/store/api';
import { NEWEST } from '@/lib/store/fixtures/listings';
import { PLUGIN_ID, SUMMARY_MAX, type ApiListing, type Translations } from '@/lib/store/listing';
import { hasHidden } from '@/lib/store/safe';
import { rank } from '@/lib/store/search';
import { SUMMARIES } from '@/lib/store/summaries';

const CHINESE = '数据包级全息：文字、物品、方块三种显示。';

/** The first fixture as the plugin `id`, with the creator's own texts. */
function listing(id: string, summary: string, translations: Translations = {}, description: string | null = null): ApiListing {
	const { entry } = NEWEST[0];
	return { ...NEWEST[0], id, entry: { ...entry, name: id, summary, approval: { ...entry.approval, id } }, translations, description };
}

const serving = (l: ApiListing): Get => async (path) => (path === '/listings' ? { listings: [l] } : { releases: [l] });

/** The summary on the browse page and on the plugin's own page, which have to agree. */
async function shown(l: ApiListing, locale: Locale) {
	const [card] = (await catalogue(serving(l), locale)).projects;
	const page = await findProject(l.id, serving(l), locale);
	assert.equal(card.listing.directory.summary, page?.listing.directory.summary);
	return card.listing.directory.summary;
}

test('every summary fits a listing and keeps its commands, files and versions', () => {
	for (const [id, { of, ...ours }] of Object.entries(SUMMARIES)) {
		assert.match(id, PLUGIN_ID);
		const kept = of.match(/(?<=^|[\s(])\/[a-z]+|plugins\/[\w/]*(?:\.\w+)?|\bconfig\.toml|\d+(?:\.\d+)+/g) ?? [];
		for (const [locale, summary] of Object.entries(ours)) {
			const at = `${id} ${locale}`;
			assert.ok((LOCALES as readonly string[]).includes(locale), at);
			assert.ok(summary && summary === summary.trim() && summary !== of, at);
			assert.ok([...summary].length <= SUMMARY_MAX, `${at}: ${[...summary].length} characters`);
			assert.ok(!hasHidden(summary), at);
			for (const part of kept) assert.ok(summary.includes(part) || summary.includes(part.replace('.', ',')), `${at} leaves out ${part}`);
		}
	}
});

test('a plugin without translations has a summary in every language, and is found by it', async () => {
	const l = listing('atlas', SUMMARIES.atlas.of);
	assert.equal(await shown(l, 'en'), SUMMARIES.atlas.of);
	for (const locale of LOCALES) if (locale !== 'en') assert.equal(await shown(l, locale), SUMMARIES.atlas[locale], locale);
	const { projects } = await catalogue(serving(l), 'nb');
	assert.equal(rank(projects, 'nettkart', 'auto', () => [])[0]?.id, 'atlas');
});

test("a creator's own summary comes before the site's, a language at a time", async () => {
	const l = listing('atlas', SUMMARIES.atlas.of, { nb: { summary: 'Mitt eget kart.' }, sv: { description: '# Karta' } });
	assert.equal(await shown(l, 'nb'), 'Mitt eget kart.');
	assert.equal(await shown(l, 'sv'), SUMMARIES.atlas.sv);
	assert.equal((await findProject('atlas', serving(l), 'sv'))?.listing.description, '# Karta');
});

test("a summary the creator has changed isn't shown in its old translation", async () => {
	assert.equal(await shown(listing('atlas', 'A map of the Overworld.'), 'nb'), 'A map of the Overworld.');
	const l = listing('fancyholograms', CHINESE, { en: { summary: 'Holograms, now in color.' } });
	assert.equal(await shown(l, 'nb'), 'Holograms, now in color.');
});

test("a Chinese listing is Chinese to Chinese readers, and English where it isn't translated", async () => {
	const l = listing('newcomer', CHINESE, { en: { name: 'Newcomer', summary: 'Holograms.', description: '# Holograms' } }, '# 全息');
	for (const locale of LOCALES) {
		const p = await findProject('newcomer', serving(l), locale);
		const chinese = locale === 'zh';
		assert.equal(p?.listing.directory.summary, chinese ? CHINESE : 'Holograms.', locale);
		assert.equal(p?.listing.description, chinese ? '# 全息' : '# Holograms', locale);
	}
	const japanese = listing('newcomer', 'ホログラムを表示します。', { en: { summary: 'Holograms.' } });
	assert.equal(await shown(japanese, 'ja'), 'ホログラムを表示します。');
	assert.equal(await shown(japanese, 'zh'), 'Holograms.');
	assert.equal(await shown(listing('newcomer', CHINESE), 'nb'), CHINESE, 'without an English text there is only the default');
});

test('the ports with a Chinese default have a summary in every other language', async () => {
	for (const id of ['fancyholograms', 'fancynpcs', 'invseeplusplus', 'tabmotd']) {
		const l = listing(id, CHINESE, { en: { summary: SUMMARIES[id].of } });
		assert.equal(await shown(l, 'zh'), CHINESE);
		for (const locale of LOCALES) if (locale !== 'zh' && locale !== 'en') assert.equal(await shown(l, locale), SUMMARIES[id][locale], `${id} ${locale}`);
	}
});

test("a plugin page's description for search and link previews is in the visitor's language", async () => {
	const base = process.env.CALCITE_DIRECTORY_URL;
	const real = globalThis.fetch;
	process.env.CALCITE_DIRECTORY_URL = 'https://summaries.example.invalid';
	globalThis.fetch = (() => Promise.resolve(Response.json({ releases: [listing('headdrop', SUMMARIES.headdrop.of)] }))) as typeof fetch;
	try {
		const de = await projectMetadata({ params: Promise.resolve({ locale: 'de', id: 'headdrop' }) });
		assert.equal(de.description, SUMMARIES.headdrop.de);
	} finally {
		globalThis.fetch = real;
		if (base === undefined) delete process.env.CALCITE_DIRECTORY_URL;
		else process.env.CALCITE_DIRECTORY_URL = base;
	}
});
