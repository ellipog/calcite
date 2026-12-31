// What search engines and language models read: titles, descriptions, structured data and llms.txt.

import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import nextConfig from '../../next.config';
import { generateMetadata as downloadMetadata } from '@/app/[locale]/download/page';
import { DEFAULT_RELEASE_LINE } from './downloads';
import { docHref, searchTitle } from './docs';
import { LOCALES } from './i18n/config';
import { getServerDict } from './i18n/server';
import { getStoreDict } from './i18n/store';
import { softwareLd } from './ld';
import { llmsFull, llmsIndex } from './llms';
import { newestVersion } from './releases';
import { docs } from './repo';
import { SITE } from './site';

const originalFetch = globalThis.fetch;
afterEach(() => {
	globalThis.fetch = originalFetch;
});

for (const locale of LOCALES) {
	test(`${locale}: no two docs pages have the same title or description`, () => {
		for (const words of [docs(locale).map((d) => searchTitle(d, locale)), docs(locale).map((d) => d.description)]) {
			assert.deepEqual(words.filter((w, i) => words.indexOf(w) !== i), []);
		}
	});

	test(`${locale}: the download page's title has the Minecraft version and the systems`, async () => {
		const { title, description } = await downloadMetadata({ params: Promise.resolve({ locale }) });
		const { absolute } = title as { absolute: string };
		for (const words of [absolute, description ?? '']) {
			for (const word of ['Calcite', DEFAULT_RELEASE_LINE.version, 'Windows', 'Linux', 'macOS']) assert.ok(words.includes(word), `${word} in ${words}`);
			assert.doesNotMatch(words, /[{}]/);
		}
	});

	test(`${locale}: the mod ports page has its own description`, () => {
		const { description, ports } = getStoreDict(locale).meta;
		assert.notEqual(ports, description);
	});
}

test('the web app manifest and the link preview use the English home page title', () => {
	assert.equal(SITE.title, getServerDict('en').site.title);
});

test('a page of the plugin API reference and the guide page beside it are told apart', () => {
	const title = (slug: string) => searchTitle(docs('en').find((d) => d.slug === slug)!);
	assert.equal(title('events'), 'Events (plugin guide)');
	assert.equal(title('plugin-api-events'), 'Events (API reference)');
	assert.equal(title('plugin-api-event'), 'Event functions (API reference)');
	assert.equal(title('reloading'), 'Reloading');
	assert.equal(title('plugin-api'), 'calcite_v1 reference');
});

test('the software version is the newest release, else the newest nightly, else nothing', async () => {
	const nightly = { tag_name: 'nightly-2026-12-27', draft: false, prerelease: true, published_at: '2026-12-27T02:00:00Z', created_at: '2026-12-27T02:00:00Z', assets: [] };
	const older = { ...nightly, tag_name: 'nightly-2026-12-24', published_at: '2026-12-24T02:00:00Z' };
	const maintenance = { ...nightly, tag_name: '26.3-2026-12-28', published_at: '2026-12-28T02:00:00Z' };
	const release = (tag_name: string, more = {}) => ({ ...nightly, tag_name, prerelease: false, ...more });
	const answer = async (body: unknown, status = 200) => {
		globalThis.fetch = async () => Response.json(body, { status });
		return newestVersion();
	};
	assert.equal(await answer([maintenance, older, nightly]), 'nightly-2026-12-27');
	assert.equal(await answer([nightly, release('v1.0.0'), release('v1.0.10'), release('v1.0.9')]), '1.0.10');
	assert.equal(await answer([nightly, release('v2.0.0', { draft: true }), release('v1.1.0', { prerelease: true })]), 'nightly-2026-12-27');
	assert.equal(await answer([]), undefined);
	assert.equal(await answer({}, 503), undefined);

	assert.equal(softwareLd('en', '1.0.0').softwareVersion, '1.0.0');
	assert.ok(!('softwareVersion' in softwareLd('en')));
	assert.equal(softwareLd('nb').downloadUrl, 'https://calcitemc.com/nb/download');
});

test('llms.txt lists every docs page, and llms-full.txt has their text with full links', async () => {
	const index = llmsIndex(), full = llmsFull();
	assert.match(index, /^# Calcite\n\n> /);
	for (const d of docs()) {
		const url = SITE.url + docHref(d);
		assert.ok(index.includes(`](${url}): ${d.description.slice(0, 40)}`), url);
		assert.ok(full.includes(`\n# ${d.title}\n\n${url}\n`), url);
	}
	const prose = full.replace(/^ *```[\s\S]*?^ *```$/gm, '').replace(/`[^`\n]*`/g, '');
	assert.deepEqual([...prose.matchAll(/\]\((?!https?:|mailto:)[^)\s]*\)/g)].map((m) => m[0]), []);
	assert.doesNotMatch(prose, /^<!--/m);

	// Not among the pages that go to app/[locale].
	const { afterFiles } = (await nextConfig('phase-production-build').rewrites?.()) as { afterFiles: { source: string }[] };
	assert.ok(afterFiles[1].source.includes('|llms(?:-full)?\\.txt$|'));
});
