import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOGOS, logoPNG, logoSVG, TONES } from '../brand/logo';
import { INK, PAPER } from '../dither/math';
import { getBrandDict } from './brand';
import { LOCALES } from './config';

test("every language has the brand page's texts, and a search result shows its description whole", () => {
	const keys = Object.keys(getBrandDict('en')).sort();
	for (const locale of LOCALES) {
		const d = getBrandDict(locale);
		assert.deepEqual(Object.keys(d).sort(), keys, locale);
		for (const [key, text] of Object.entries(d)) assert.ok(text.trim(), `${locale}: ${key} is empty`);
		assert.ok(d.description.length <= 160, `${locale}, ${d.description.length} characters`);
	}
});

test("the logo's files are drawn in one color, with the symbol's dots on whole pixels", () => {
	for (const id of LOGOS)
		for (const tone of TONES) {
			const svg = logoSVG(id, tone);
			assert.ok(svg.includes(`fill="${tone === 'blue' ? INK : PAPER}"`), `${id}, ${tone}`);
			assert.ok(!/undefined|NaN|<text/.test(svg), `${id}, ${tone}`);
		}
	assert.equal(logoPNG('symbol').width % 64, 0);
	// beside the name, the 64 cells are 128 of the drawing's 464 units
	assert.equal(((logoPNG('logo').width / 464) * 128) % 64, 0);
	assert.deepEqual(logoPNG('logo'), { width: 1856, height: 512 });
});
