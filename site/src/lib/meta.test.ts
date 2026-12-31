import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCALES } from './i18n/config';
import { getServerDict } from './i18n/server';
import { meta } from './meta';

type Card = { url: string; alt: string; width: number; height: number };
const cardOf = (m: ReturnType<typeof meta>) => (m.openGraph?.images as Card[])[0];

test('each page describes its card in its own language, at the address the card has', () => {
	for (const locale of LOCALES) {
		const d = getServerDict(locale);
		const p = d.pages.profile;
		const card = cardOf(meta({ title: p.title, description: p.description, path: '/profile', locale }));
		assert.equal(card.url, `/${locale}/profile/opengraph-image`);
		assert.ok(card.alt.startsWith(p.title), card.alt);
		assert.ok(card.alt.includes(p.description.slice(0, 20)), card.alt);

		const home = cardOf(meta({ description: d.site.description, path: '/', locale }));
		assert.equal(home.url, `/${locale}/opengraph-image`);
		assert.ok(home.alt.startsWith('Calcite') && home.alt.endsWith(d.site.phrase), home.alt);
	}
});
