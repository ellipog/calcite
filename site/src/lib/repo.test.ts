import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCALES } from './i18n/config';
import { docs } from './repo';

test('plugin guide pages use the Plugins sidebar heading in every locale', () => {
	const labels = { en: 'Plugins', es: 'Plugins', ja: 'プラグイン', pt: 'Plugins', zh: '插件' };
	for (const locale of LOCALES) {
		for (const slug of ['host-api', 'worlds-and-blocks']) {
			assert.equal(docs(locale).find((page) => page.slug === slug)?.group, labels[locale], `${locale}: ${slug}`);
		}
	}
});
