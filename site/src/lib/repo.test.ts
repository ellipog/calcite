import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCALES } from './i18n/config';
import { docs, samples } from './repo';

test('plugin guide pages use the Plugins sidebar heading in every locale', () => {
	const labels = { en: 'Plugins', es: 'Plugins', ja: 'プラグイン', pt: 'Plugins', nb: 'Plugins', sv: 'Pluginer', zh: '插件' };
	for (const locale of LOCALES) {
		for (const slug of ['host-api', 'worlds-and-blocks']) {
			assert.equal(docs(locale).find((page) => page.slug === slug)?.group, labels[locale], `${locale}: ${slug}`);
		}
	}
});

test('translated sample tables load the same plugin sources as English', () => {
	const sources = (locale: (typeof LOCALES)[number]) => samples(locale).map(({ id, path, code }) => ({ id, path, code }));
	const expected = sources('en');
	assert.equal(expected.length, 5);
	for (const locale of LOCALES) assert.deepEqual(sources(locale), expected, locale);
});
