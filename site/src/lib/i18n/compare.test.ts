import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMPARE_EN, getCompareDict, type CompareDict } from './compare';
import { LOCALES } from './config';

const links = (text: string) => [...text.matchAll(/\]\(([^)]*)\)/g)].map((m) => m[1]).sort();
const codes = (text: string) => [...text.matchAll(/`([^`]*)`/g)].map((m) => m[1]).sort();
const fields = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const texts = (c: CompareDict) => [
	c.checked,
	c.speed.text,
	...Object.values(c.basalt),
	...c.picks.items.flatMap((p) => [p.pick, p.text]),
	...c.questions.items.map((q) => q.a),
];

test('every language compares the same servers, with the same links, commands and values', () => {
	const english = texts(COMPARE_EN);
	for (const locale of LOCALES) {
		const c = getCompareDict(locale);
		const said = texts(c);
		assert.ok(c.table.rows.some(([name]) => name === 'Basalt'), locale);
		assert.ok(c.questions.items.some(({ a }) => a.includes('https://basaltmc.org/')), locale);
		for (const value of Object.values(c.basalt)) assert.ok(value.trim(), locale);
		assert.equal(said.length, english.length, locale);
		said.forEach((text, i) => {
			assert.deepEqual(links(text), links(english[i]), `${locale}: ${text}`);
			assert.deepEqual(codes(text), codes(english[i]), `${locale}: ${text}`);
			assert.deepEqual(fields(text), fields(english[i]), `${locale}: ${text}`);
		});
		assert.deepEqual(c.table.rows.map((r) => r[0]), COMPARE_EN.table.rows.map((r) => r[0]), locale);
		for (const row of c.table.rows) assert.equal(row.length, c.table.columns.length, `${locale}: ${row[0]}`);
	}
});
