import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCALES } from './config';
import { getToolsDict, TOOLS_EN } from './tools';

type Texts = { [key: string]: string | Texts };
const flat = (d: Texts, at = ''): [string, string][] => Object.entries(d).flatMap(([k, v]) => (typeof v === 'string' ? [[at + k, v] as [string, string]] : flat(v, `${at}${k}.`)));
const fields = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

test('every language has the tools\' texts, with the same values filled in', () => {
	const english = new Map(flat(TOOLS_EN as unknown as Texts));
	for (const locale of LOCALES) {
		const said = flat(getToolsDict(locale) as unknown as Texts);
		assert.equal(said.length, english.size, locale);
		for (const [key, text] of said) {
			assert.ok(text.trim(), `${locale}: ${key} is empty`);
			assert.deepEqual(fields(text), fields(english.get(key) ?? ''), `${locale}: ${key}`);
		}
	}
});

test('a search result shows each description whole', () => {
	for (const locale of LOCALES) {
		const { motd, properties, pregen } = getToolsDict(locale);
		for (const { description } of [motd, properties, pregen]) assert.ok(description.length <= 160, `${locale}, ${description.length} characters: ${description}`);
	}
});
