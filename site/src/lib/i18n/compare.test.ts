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
	...c.picks.items.flatMap((p) => [p.pick, p.text]),
	...c.questions.items.map((q) => q.a),
];

test('every language compares the same servers, with the same links, commands and values', () => {
	const english = texts(COMPARE_EN);
	for (const locale of LOCALES) {
		const c = getCompareDict(locale);
		const said = texts(c);
		const basalt = c.table.rows.find(([name]) => name === 'Basalt');
		assert.ok(basalt, locale);
		for (const plugin of ['Lua', 'Wasm', 'Shim']) assert.ok(basalt[1].includes(plugin), locale);
		const mods = basalt[2].split(/\W+/);
		for (const mod of ['Fabric', 'NeoForge', 'Forge']) assert.ok(mods.includes(mod), locale);
		const release = 'https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3';
		assert.equal(c.questions.items.filter(({ a }) => a.includes(release)).length, 2, locale);
		const bedrock = said.filter((text) => text.includes('https://basaltmc.org/docs/server/compatibility'));
		assert.equal(bedrock.length, 2, locale);
		for (const text of bedrock) {
			for (const key of ['/ban', '/whitelist', 'max-players']) assert.ok(codes(text).includes(key), locale);
		}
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
