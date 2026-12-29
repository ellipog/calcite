import assert from 'node:assert/strict';
import { test } from 'node:test';
import { githubNumbers, modelBands, modelName, readNumbers, type GithubNumbers } from './github';
import { LOCALES } from './i18n/config';
import { getGithubDict } from './i18n/github';

const file = {
	updated: '2026-12-29',
	first: '2026-12-02',
	merged: 1944,
	week: { merged: 757, minutes: 43 },
	ci: { passed: 1027, failed: 114, minutes: 14, slow: 42 },
	days: [{ day: '2026-12-28', merged: 132 }],
	speed: [{ day: '2026-12-28', merge: 66, ci: 13 }],
	hours: Array.from({ length: 168 }, () => 1),
	models: [{ day: '2026-12-28', models: { 'gpt-6-3-astra': 3, none: 1 } }],
	people: [{ login: 'someone', id: 1, merged: 2 }],
};

test('reads the numbers, and nothing when a part is missing or wrong', () => {
	assert.deepEqual(readNumbers(file), file);
	for (const wrong of [
		null,
		'x',
		{},
		{ ...file, updated: '29.12.2026' },
		{ ...file, week: { merged: 1 } },
		{ ...file, hours: [1, 2] },
		{ ...file, days: [] },
		{ ...file, speed: [null] },
		{ ...file, models: [{ day: '2026-12-28', models: {} }] },
		{ ...file, models: [{ day: '2026-12-28', models: { '<b>': 1 } }] },
		{ ...file, people: [{ login: 'a/b', id: 1, merged: 1 }] },
	]) {
		assert.equal(readNumbers(wrong), null);
	}
});

test('keeps the last numbers when GitHub is away', async () => {
	const real = globalThis.fetch;
	let answer: () => Response = () => new Response('busy', { status: 503 });
	globalThis.fetch = (async () => answer()) as unknown as typeof fetch;
	try {
		assert.equal(await githubNumbers(), null);
		answer = () => Response.json(file);
		assert.equal((await githubNumbers())?.merged, 1944);
		answer = () => {
			throw new Error('refused');
		};
		assert.equal((await githubNumbers())?.merged, 1944);
	} finally {
		globalThis.fetch = real;
	}
});

test('names a model from its id', () => {
	assert.equal(modelName('claude-opus-5-6'), 'Claude Opus 5.6');
	assert.equal(modelName('gpt-6-3-astra'), 'GPT 6.3 Astra');
	assert.equal(modelName('deepseek-v4-1-flash'), 'DeepSeek V4.1 Flash');
	assert.equal(modelName('new-model-7'), 'New Model 7');
});

test('fills every day, with the least used models together', () => {
	const days: GithubNumbers['models'] = [
		{ day: '2026-12-28', models: { a: 6, b: 2, c: 1, d: 1 } },
		{ day: '2026-12-29', models: { b: 5 } },
	];
	const { bands, shares } = modelBands(days, 2);
	assert.deepEqual(bands, ['b', 'a', null]);
	for (const s of shares) assert.ok(Math.abs(s.reduce((x, v) => x + v, 0) - 1) < 1e-9);
	assert.ok(Math.abs(shares[0][2] - 0.2) < 1e-9);
	assert.deepEqual(shares[1], [1, 0, 0]);
	assert.deepEqual(modelBands(days, 3).bands, ['b', 'a', 'c', 'd']);
});

test('every language has the same text, with the same values in it', () => {
	const texts = (v: unknown): string[] => (typeof v === 'string' ? [v] : Object.values(v as object).flatMap(texts));
	const fields = (t: string) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
	const english = texts(getGithubDict('en'));
	for (const locale of LOCALES) {
		const said = texts(getGithubDict(locale));
		assert.equal(said.length, english.length, locale);
		said.forEach((t, i) => {
			assert.ok(t.trim(), `${locale}: ${english[i]}`);
			assert.deepEqual(fields(t), fields(english[i]), `${locale}: ${t}`);
		});
	}
});
